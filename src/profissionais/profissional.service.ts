import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { roleMatchesTenant } from '../auth/role-compatibility';
import type { PrincipalAutenticado } from '../auth/auth.types';
import type { CriarProfissionalDto } from './dto/criar-profissional.dto';
import type { CriarVinculoProfissionalDto } from './dto/criar-vinculo-profissional.dto';
import type { ListarProfissionaisQueryDto } from './dto/listar-profissionais-query.dto';

@Injectable()
export class ProfissionalService {
  constructor(private readonly prisma: PrismaService) {}

  listar(
    principal: PrincipalAutenticado,
    filtros: ListarProfissionaisQueryDto,
  ) {
    const escopo = this.obterEscopoListagem(principal);
    const now = new Date();
    const vinculoAtivo = {
      status: 'ATIVO' as const,
      inicioEm: { lte: now },
      OR: [{ fimEm: null }, { fimEm: { gt: now } }],
      tenant: {
        status: 'ATIVO' as const,
        ...(escopo.papel === 'GESTOR'
          ? {
              OR: [
                { id: escopo.tenantId, tipo: 'SECRETARIA' as const },
                { parentId: escopo.tenantId, tipo: 'UNIDADE' as const },
              ],
            }
          : { id: escopo.tenantId, tipo: 'UNIDADE' as const }),
      },
    };
    const nome = filtros.nome?.trim();
    if (filtros.nome !== undefined && !nome) {
      throw new BadRequestException('Nome não pode ficar vazio');
    }

    return this.prisma.profissional.findMany({
      where: {
        pessoa: {
          ...(nome && {
            nomeCompleto: { contains: nome, mode: 'insensitive' },
          }),
          ...(filtros.cpf && {
            cpf: this.normalizeCpf(filtros.cpf),
          }),
        },
        ...(escopo.papel === 'GESTOR'
          ? {
              OR: [
                { vinculos: { none: {} } },
                { vinculos: { some: vinculoAtivo } },
              ],
            }
          : { vinculos: { some: vinculoAtivo } }),
      },
      orderBy: [{ pessoa: { nomeCompleto: 'asc' } }, { id: 'asc' }],
      select: {
        id: true,
        matricula: true,
        pessoa: {
          select: {
            id: true,
            nomeCompleto: true,
            cpf: true,
          },
        },
        vinculos: {
          where: vinculoAtivo,
          select: {
            id: true,
            papel: true,
            status: true,
            inicioEm: true,
            fimEm: true,
            tenant: {
              select: {
                id: true,
                codigo: true,
                nome: true,
                tipo: true,
              },
            },
          },
          orderBy: [{ tenant: { nome: 'asc' } }, { papel: 'asc' }],
        },
      },
    });
  }

  async criar(input: CriarProfissionalDto) {
    const dados = this.prepararDados(input);

    try {
      return await this.prisma.$transaction(async (transaction) => {
        const pessoaExistente = await transaction.pessoa.findUnique({
          where: { cpf: dados.cpf },
          select: { id: true },
        });
        const pessoa =
          pessoaExistente ??
          (await transaction.pessoa.create({
            data: {
              nomeCompleto: dados.nomeCompleto,
              cpf: dados.cpf,
              dataNascimento: dados.dataNascimento,
            },
            select: { id: true },
          }));

        const profissionalExistente = await transaction.profissional.findUnique(
          {
            where: { pessoaId: pessoa.id },
            select: { id: true },
          },
        );
        if (profissionalExistente) {
          throw new ConflictException(
            'Esta pessoa já possui um perfil profissional',
          );
        }

        return transaction.profissional.create({
          data: {
            pessoaId: pessoa.id,
            matricula: dados.matricula,
          },
          select: {
            id: true,
            matricula: true,
            pessoa: {
              select: {
                id: true,
                nomeCompleto: true,
                dataNascimento: true,
              },
            },
          },
        });
      });
    } catch (error) {
      if (this.isUniqueConstraintViolation(error)) {
        throw new ConflictException(
          'CPF, matrícula ou perfil profissional já cadastrado',
        );
      }

      throw error;
    }
  }

  async criarVinculo(
    principal: PrincipalAutenticado,
    profissionalId: string,
    input: CriarVinculoProfissionalDto,
  ) {
    if (principal.tipo !== 'PROFISSIONAL' || !principal.vinculo) {
      throw new ForbiddenException(
        'É necessário selecionar um vínculo profissional ativo',
      );
    }

    const papelAutor = principal.vinculo.papel;
    let tenantId: string;

    if (papelAutor === 'ADMIN_UNIDADE') {
      if (principal.vinculo.tipoTenant !== 'UNIDADE') {
        throw new ForbiddenException(
          'Administrador de unidade deve operar no escopo da própria unidade',
        );
      }

      if (input.tenantId && input.tenantId !== principal.vinculo.tenantId) {
        throw new ForbiddenException(
          'Administrador de unidade só pode criar vínculos para sua unidade',
        );
      }

      tenantId = principal.vinculo.tenantId;
    } else if (papelAutor === 'GESTOR') {
      if (principal.vinculo.tipoTenant !== 'SECRETARIA' || !input.tenantId) {
        throw new BadRequestException(
          'Gestor deve informar o tenant do novo vínculo',
        );
      }

      tenantId = input.tenantId;
    } else {
      throw new ForbiddenException(
        'Somente gestores e administradores de unidade podem criar vínculos',
      );
    }

    try {
      return await this.prisma.$transaction(async (transaction) => {
        const profissional = await transaction.profissional.findUnique({
          where: { id: profissionalId },
          select: { id: true },
        });
        if (!profissional) {
          throw new NotFoundException('Perfil profissional não encontrado');
        }

        const tenant = await transaction.tenant.findFirst({
          where: { id: tenantId, status: 'ATIVO' },
          select: { id: true, tipo: true },
        });
        if (!tenant) {
          throw new NotFoundException('Tenant ativo não encontrado');
        }

        if (!roleMatchesTenant(input.papel, tenant.tipo)) {
          throw new BadRequestException(
            'O cargo não é compatível com o tipo do tenant',
          );
        }

        return transaction.vinculoProfissional.create({
          data: {
            profissionalId,
            tenantId: tenant.id,
            papel: input.papel,
          },
          select: {
            id: true,
            papel: true,
            status: true,
            inicioEm: true,
            tenant: {
              select: {
                id: true,
                codigo: true,
                nome: true,
                tipo: true,
              },
            },
          },
        });
      });
    } catch (error) {
      if (this.isUniqueConstraintViolation(error)) {
        throw new ConflictException(
          'Este profissional já possui esse cargo no tenant',
        );
      }

      throw error;
    }
  }

  async buscarPorId(id: string) {
    const now = new Date();
    const profissional = await this.prisma.profissional.findUnique({
      where: { id },
      select: {
        id: true,
        matricula: true,
        pessoa: {
          select: {
            id: true,
            nomeCompleto: true,
            dataNascimento: true,
          },
        },
        vinculos: {
          where: {
            status: 'ATIVO',
            inicioEm: { lte: now },
            AND: [{ OR: [{ fimEm: null }, { fimEm: { gt: now } }] }],
            tenant: { status: 'ATIVO' },
          },
          select: {
            id: true,
            papel: true,
            tenant: {
              select: {
                id: true,
                codigo: true,
                nome: true,
                tipo: true,
              },
            },
          },
          orderBy: [{ tenant: { nome: 'asc' } }, { papel: 'asc' }],
        },
      },
    });

    if (!profissional) {
      return null;
    }

    return {
      ...profissional,
      vinculos: profissional.vinculos.filter((vinculo) =>
        roleMatchesTenant(vinculo.papel, vinculo.tenant.tipo),
      ),
    };
  }

  private prepararDados(input: CriarProfissionalDto) {
    const nomeCompleto = input.nomeCompleto.trim();
    if (!nomeCompleto || nomeCompleto.length > 160) {
      throw new BadRequestException(
        'Nome completo deve ter entre 1 e 160 caracteres',
      );
    }

    const valorCpf = input.cpf.trim();
    if (!/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(valorCpf)) {
      throw new BadRequestException('CPF deve conter 11 dígitos');
    }

    const matricula = input.matricula?.trim() || null;
    if (matricula && matricula.length > 60) {
      throw new BadRequestException(
        'Matrícula deve ter no máximo 60 caracteres',
      );
    }

    const dataNascimento = input.dataNascimento
      ? new Date(`${input.dataNascimento}T00:00:00.000Z`)
      : null;
    if (dataNascimento && Number.isNaN(dataNascimento.getTime())) {
      throw new BadRequestException('Data de nascimento inválida');
    }

    return {
      nomeCompleto,
      cpf: valorCpf.replace(/\D/g, ''),
      dataNascimento,
      matricula,
    };
  }

  private obterEscopoListagem(principal: PrincipalAutenticado) {
    if (principal.tipo === 'PROFISSIONAL' && principal.vinculo) {
      if (
        principal.vinculo.papel === 'GESTOR' &&
        principal.vinculo.tipoTenant === 'SECRETARIA'
      ) {
        return {
          papel: 'GESTOR' as const,
          tenantId: principal.vinculo.tenantId,
        };
      }

      if (
        principal.vinculo.papel === 'ADMIN_UNIDADE' &&
        principal.vinculo.tipoTenant === 'UNIDADE'
      ) {
        return {
          papel: 'ADMIN_UNIDADE' as const,
          tenantId: principal.vinculo.tenantId,
        };
      }
    }

    throw new ForbiddenException(
      'Vínculo sem permissão para listar profissionais',
    );
  }

  private normalizeCpf(cpf: string): string {
    return cpf.replace(/\D/g, '');
  }

  private isUniqueConstraintViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    );
  }
}
