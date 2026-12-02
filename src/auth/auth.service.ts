import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { verify } from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import type { PrincipalAutenticado } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { roleMatchesTenant } from './role-compatibility';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async loginCidadao({ cpf, password }: LoginDto) {
    const account = await this.prisma.contaCidadao.findFirst({
      where: {
        cidadao: {
          pessoa: { cpf: this.normalizeCpf(cpf) },
        },
      },
      select: {
        id: true,
        cidadaoId: true,
        senhaHash: true,
        status: true,
        cidadao: {
          select: {
            pessoa: {
              select: { nomeCompleto: true },
            },
          },
        },
      },
    });

    if (
      !account ||
      account.status !== 'ATIVA' ||
      !(await verify(password, account.senhaHash))
    ) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    await this.prisma.contaCidadao.update({
      where: { id: account.id },
      data: { ultimoAcessoEm: new Date() },
    });

    const accessToken = await this.jwtService.signAsync({
      sub: account.id,
      tipo: 'CIDADAO',
      cidadaoId: account.cidadaoId,
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: 900,
      cidadao: {
        id: account.cidadaoId,
        nome: account.cidadao.pessoa.nomeCompleto,
      },
    };
  }

  async loginProfissional({ cpf, password }: LoginDto) {
    const now = new Date();
    const account = await this.prisma.contaProfissional.findFirst({
      where: {
        profissional: {
          pessoa: { cpf: this.normalizeCpf(cpf) },
        },
      },
      select: {
        id: true,
        profissionalId: true,
        senhaHash: true,
        status: true,
        profissional: {
          select: {
            pessoa: {
              select: { nomeCompleto: true },
            },
            vinculos: {
              where: {
                status: 'ATIVO',
                inicioEm: { lte: now },
                AND: [
                  { OR: [{ fimEm: null }, { fimEm: { gt: now } }] },
                  {
                    OR: [
                      {
                        papel: 'GESTOR',
                        tenant: { tipo: 'SECRETARIA' },
                      },
                      {
                        papel: { in: ['ADMIN_UNIDADE', 'ATENDENTE'] },
                        tenant: { tipo: 'UNIDADE' },
                      },
                    ],
                  },
                ],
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
        },
      },
    });

    if (
      !account ||
      account.status !== 'ATIVA' ||
      !(await verify(password, account.senhaHash))
    ) {
      throw new UnauthorizedException('Credenciais inválidas');
    }

    await this.prisma.contaProfissional.update({
      where: { id: account.id },
      data: { ultimoAcessoEm: new Date() },
    });

    const accessToken = await this.jwtService.signAsync({
      sub: account.id,
      tipo: 'PROFISSIONAL',
      profissionalId: account.profissionalId,
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: 900,
      profissional: {
        id: account.profissionalId,
        nome: account.profissional.pessoa.nomeCompleto,
      },
      vinculos: account.profissional.vinculos,
    };
  }

  async selecionarVinculo(principal: PrincipalAutenticado, vinculoId: string) {
    if (principal.tipo !== 'PROFISSIONAL') {
      throw new ForbiddenException(
        'Somente contas profissionais podem selecionar vínculo',
      );
    }

    const selecao = await this.prisma.$transaction(async (transaction) => {
      const account = await transaction.contaProfissional.findUnique({
        where: { id: principal.sub },
        select: { id: true, profissionalId: true, status: true },
      });

      if (
        !account ||
        account.status !== 'ATIVA' ||
        account.profissionalId !== principal.profissionalId
      ) {
        throw new UnauthorizedException('Conta indisponível');
      }

      const now = new Date();
      const vinculo = await transaction.vinculoProfissional.findFirst({
        where: {
          id: vinculoId,
          profissionalId: account.profissionalId,
          status: 'ATIVO',
          inicioEm: { lte: now },
          AND: [{ OR: [{ fimEm: null }, { fimEm: { gt: now } }] }],
          tenant: { status: 'ATIVO' },
        },
        select: {
          id: true,
          tenantId: true,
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
      });

      if (!vinculo) {
        throw new ForbiddenException('Vínculo não ativo para esta conta');
      }

      if (!roleMatchesTenant(vinculo.papel, vinculo.tenant.tipo)) {
        throw new ForbiddenException('Papel incompatível com o tenant');
      }

      if (principal.vinculo?.id !== vinculo.id) {
        await transaction.eventoSelecaoVinculo.create({
          data: {
            contaProfissionalId: account.id,
            vinculoAnteriorId: principal.vinculo?.id ?? null,
            vinculoNovoId: vinculo.id,
          },
        });
      }

      return { account, vinculo };
    });

    const accessToken = await this.jwtService.signAsync({
      sub: selecao.account.id,
      tipo: 'PROFISSIONAL',
      profissionalId: selecao.account.profissionalId,
      vinculoId: selecao.vinculo.id,
      tenantId: selecao.vinculo.tenantId,
      papel: selecao.vinculo.papel,
      tipoTenant: selecao.vinculo.tenant.tipo,
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: 900,
      vinculo: {
        id: selecao.vinculo.id,
        papel: selecao.vinculo.papel,
        tenant: selecao.vinculo.tenant,
      },
    };
  }

  private normalizeCpf(cpf: string): string {
    return cpf.replace(/\D/g, '');
  }

}
