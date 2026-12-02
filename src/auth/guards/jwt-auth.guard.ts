import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  EscopoProfissional,
  PapelProfissional,
  PrincipalAutenticado,
  RequisicaoAutenticada,
  TipoTenant,
} from '../auth.types';
import { roleMatchesTenant } from '../role-compatibility';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequisicaoAutenticada>();
    const authorization = request.headers.authorization;
    const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) {
      throw new UnauthorizedException('Token Bearer obrigatório');
    }

    const principal = this.parsePrincipal(await this.verifyToken(token));
    await this.validateAccount(principal);
    if (principal.tipo === 'PROFISSIONAL' && principal.vinculo) {
      await this.validateVinculo(principal, principal.vinculo);
    }

    request.principal = principal;
    return true;
  }

  private async verifyToken(token: string): Promise<Record<string, unknown>> {
    try {
      return await this.jwtService.verifyAsync<Record<string, unknown>>(token);
    } catch (error) {
      if (
        error instanceof Error &&
        ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(
          error.name,
        )
      ) {
        throw new UnauthorizedException('Token inválido ou expirado');
      }

      throw error;
    }
  }

  private parsePrincipal(payload: unknown): PrincipalAutenticado {
    if (!this.isRecord(payload) || typeof payload.sub !== 'string') {
      throw new UnauthorizedException('Token inválido');
    }

    if (
      payload.tipo === 'CIDADAO' &&
      typeof payload.cidadaoId === 'string' &&
      !this.hasProfessionalScope(payload)
    ) {
      return {
        tipo: 'CIDADAO',
        sub: payload.sub,
        cidadaoId: payload.cidadaoId,
      };
    }

    if (
      payload.tipo === 'PROFISSIONAL' &&
      typeof payload.profissionalId === 'string'
    ) {
      if (!this.hasProfessionalScope(payload)) {
        return {
          tipo: 'PROFISSIONAL',
          sub: payload.sub,
          profissionalId: payload.profissionalId,
        };
      }

      if (
        typeof payload.vinculoId === 'string' &&
        typeof payload.tenantId === 'string' &&
        this.isPapel(payload.papel) &&
        this.isTipoTenant(payload.tipoTenant)
      ) {
        return {
          tipo: 'PROFISSIONAL',
          sub: payload.sub,
          profissionalId: payload.profissionalId,
          vinculo: {
            id: payload.vinculoId,
            tenantId: payload.tenantId,
            papel: payload.papel,
            tipoTenant: payload.tipoTenant,
          },
        };
      }
    }

    throw new UnauthorizedException('Token inválido');
  }

  private async validateAccount(
    principal: PrincipalAutenticado,
  ): Promise<void> {
    if (principal.tipo === 'CIDADAO') {
      const account = await this.prisma.contaCidadao.findUnique({
        where: { id: principal.sub },
        select: { cidadaoId: true, status: true },
      });

      if (
        !account ||
        account.status !== 'ATIVA' ||
        account.cidadaoId !== principal.cidadaoId
      ) {
        throw new UnauthorizedException('Conta indisponível');
      }

      return;
    }

    const account = await this.prisma.contaProfissional.findUnique({
      where: { id: principal.sub },
      select: { profissionalId: true, status: true },
    });

    if (
      !account ||
      account.status !== 'ATIVA' ||
      account.profissionalId !== principal.profissionalId
    ) {
      throw new UnauthorizedException('Conta indisponível');
    }
  }

  private async validateVinculo(
    principal: Extract<PrincipalAutenticado, { tipo: 'PROFISSIONAL' }>,
    vinculo: EscopoProfissional,
  ): Promise<void> {
    const now = new Date();
    const activeVinculo = await this.prisma.vinculoProfissional.findFirst({
      where: {
        id: vinculo.id,
        profissionalId: principal.profissionalId,
        tenantId: vinculo.tenantId,
        status: 'ATIVO',
        inicioEm: { lte: now },
        AND: [{ OR: [{ fimEm: null }, { fimEm: { gt: now } }] }],
        tenant: { status: 'ATIVO' },
      },
      select: {
        papel: true,
        tenant: { select: { tipo: true } },
      },
    });

    if (
      !activeVinculo ||
      activeVinculo.papel !== vinculo.papel ||
      activeVinculo.tenant.tipo !== vinculo.tipoTenant ||
      !roleMatchesTenant(activeVinculo.papel, activeVinculo.tenant.tipo)
    ) {
      throw new UnauthorizedException('Vínculo indisponível');
    }
  }

  private hasProfessionalScope(payload: Record<string, unknown>): boolean {
    return (
      'vinculoId' in payload ||
      'tenantId' in payload ||
      'papel' in payload ||
      'tipoTenant' in payload
    );
  }

  private isPapel(value: unknown): value is PapelProfissional {
    return (
      value === 'GESTOR' ||
      value === 'ADMIN_UNIDADE' ||
      value === 'ATENDENTE'
    );
  }

  private isTipoTenant(value: unknown): value is TipoTenant {
    return value === 'SECRETARIA' || value === 'UNIDADE';
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
