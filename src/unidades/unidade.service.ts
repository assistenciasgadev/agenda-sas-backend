import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { PrincipalAutenticado } from '../auth/auth.types';
import type { AtualizarUnidadeDto } from './dto/atualizar-unidade.dto';
import type { AlterarStatusUnidadeDto } from './dto/alterar-status-unidade.dto';
import type { CriarUnidadeDto } from './dto/criar-unidade.dto';

const UNIDADE_SELECT = {
  id: true,
  codigo: true,
  nome: true,
  tipo: true,
  status: true,
  parentId: true,
  endereco: true,
  telefone: true,
  criadoEm: true,
  atualizadoEm: true,
  parent: {
    select: {
      id: true,
      codigo: true,
      nome: true,
    },
  },
} as const;

type EscopoUnidade =
  | { papel: 'GESTOR'; tenantId: string }
  | { papel: 'ADMIN_UNIDADE'; tenantId: string };

@Injectable()
export class UnidadeService {
  constructor(private readonly prisma: PrismaService) {}

  listar(principal: PrincipalAutenticado) {
    const escopo = this.obterEscopo(principal);
    const where =
      escopo.papel === 'GESTOR'
        ? { tipo: 'UNIDADE' as const, parentId: escopo.tenantId }
        : { tipo: 'UNIDADE' as const, id: escopo.tenantId };

    return this.prisma.tenant.findMany({
      where,
      orderBy: [{ status: 'asc' }, { nome: 'asc' }],
      select: UNIDADE_SELECT,
    });
  }

  async buscarPorId(principal: PrincipalAutenticado, unidadeId: string) {
    const unidade = await this.prisma.tenant.findFirst({
      where: this.criarFiltroEscopo(this.obterEscopo(principal), unidadeId),
      select: UNIDADE_SELECT,
    });

    if (!unidade) {
      throw new NotFoundException('Unidade não encontrada');
    }

    return unidade;
  }

  async criar(principal: PrincipalAutenticado, input: CriarUnidadeDto) {
    const escopo = this.obterEscopoGestor(principal);
    const codigo = this.normalizarObrigatorio(input.codigo, 'Código');
    const nome = this.normalizarObrigatorio(input.nome, 'Nome');
    const secretaria = await this.prisma.tenant.findFirst({
      where: {
        id: escopo.tenantId,
        tipo: 'SECRETARIA',
        status: 'ATIVO',
      },
      select: { id: true },
    });

    if (!secretaria) {
      throw new ForbiddenException('Secretaria ativa não encontrada');
    }

    try {
      return await this.prisma.tenant.create({
        data: {
          codigo,
          nome,
          tipo: 'UNIDADE',
          parentId: secretaria.id,
          endereco: this.normalizarOpcional(input.endereco),
          telefone: this.normalizarOpcional(input.telefone),
        },
        select: UNIDADE_SELECT,
      });
    } catch (error) {
      if (this.isUniqueConstraintViolation(error)) {
        throw new ConflictException('Já existe um tenant com este código');
      }

      throw error;
    }
  }

  async atualizar(
    principal: PrincipalAutenticado,
    unidadeId: string,
    input: AtualizarUnidadeDto,
  ) {
    const escopo = this.obterEscopoGestor(principal);
    const where = this.criarFiltroEscopo(escopo, unidadeId);
    const unidade = await this.prisma.tenant.findFirst({
      where,
      select: { id: true },
    });

    if (!unidade) {
      throw new NotFoundException('Unidade não encontrada');
    }

    const data = {
      ...(input.codigo !== undefined && {
        codigo: this.normalizarObrigatorio(input.codigo, 'Código'),
      }),
      ...(input.nome !== undefined && {
        nome: this.normalizarObrigatorio(input.nome, 'Nome'),
      }),
      ...(input.endereco !== undefined && {
        endereco: this.normalizarOpcional(input.endereco),
      }),
      ...(input.telefone !== undefined && {
        telefone: this.normalizarOpcional(input.telefone),
      }),
    };

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('Informe ao menos um campo para atualizar');
    }

    try {
      return await this.prisma.tenant.update({
        where: { id: unidade.id },
        data,
        select: UNIDADE_SELECT,
      });
    } catch (error) {
      if (this.isUniqueConstraintViolation(error)) {
        throw new ConflictException('Já existe um tenant com este código');
      }

      throw error;
    }
  }

  async alterarStatus(
    principal: PrincipalAutenticado,
    unidadeId: string,
    input: AlterarStatusUnidadeDto,
  ) {
    const escopo = this.obterEscopoGestor(principal);
    const unidade = await this.prisma.tenant.findFirst({
      where: this.criarFiltroEscopo(escopo, unidadeId),
      select: { id: true },
    });

    if (!unidade) {
      throw new NotFoundException('Unidade não encontrada');
    }

    return this.prisma.tenant.update({
      where: { id: unidade.id },
      data: { status: input.status },
      select: UNIDADE_SELECT,
    });
  }

  private obterEscopo(principal: PrincipalAutenticado): EscopoUnidade {
    if (principal.tipo === 'PROFISSIONAL' && principal.vinculo) {
      if (
        principal.vinculo.papel === 'GESTOR' &&
        principal.vinculo.tipoTenant === 'SECRETARIA'
      ) {
        return {
          papel: 'GESTOR',
          tenantId: principal.vinculo.tenantId,
        };
      }

      if (
        principal.vinculo.papel === 'ADMIN_UNIDADE' &&
        principal.vinculo.tipoTenant === 'UNIDADE'
      ) {
        return {
          papel: 'ADMIN_UNIDADE',
          tenantId: principal.vinculo.tenantId,
        };
      }
    }

    throw new ForbiddenException('Vínculo sem permissão para acessar unidades');
  }

  private obterEscopoGestor(principal: PrincipalAutenticado) {
    const escopo = this.obterEscopo(principal);
    if (escopo.papel !== 'GESTOR') {
      throw new ForbiddenException(
        'Somente gestores da secretaria podem alterar unidades',
      );
    }

    return escopo;
  }

  private criarFiltroEscopo(escopo: EscopoUnidade, unidadeId: string) {
    return escopo.papel === 'GESTOR'
      ? {
          id: unidadeId,
          tipo: 'UNIDADE' as const,
          parentId: escopo.tenantId,
        }
      : {
          id: unidadeId,
          tipo: 'UNIDADE' as const,
          AND: [{ id: escopo.tenantId }],
        };
  }

  private normalizarObrigatorio(value: string, campo: string): string {
    const normalizado = value.trim();
    if (!normalizado) {
      throw new BadRequestException(`${campo} não pode ficar vazio`);
    }

    return normalizado;
  }

  private normalizarOpcional(value: string | null | undefined) {
    return value?.trim() || null;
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
