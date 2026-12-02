import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import type { RequisicaoAutenticada } from '../auth.types';
import { JwtAuthGuard } from './jwt-auth.guard';

jest.mock('../../prisma/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

describe('JwtAuthGuard', () => {
  const prisma = {
    contaCidadao: { findUnique: jest.fn() },
    contaProfissional: { findUnique: jest.fn() },
    vinculoProfissional: { findFirst: jest.fn() },
  };
  const jwtService = {
    verifyAsync: jest.fn(),
  };
  const guard = new JwtAuthGuard(
    jwtService as unknown as JwtService,
    prisma as unknown as PrismaService,
  );

  function createContext() {
    const request = {
      headers: { authorization: 'Bearer access-token' },
    } as unknown as RequisicaoAutenticada;
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    return { context, request };
  }

  beforeEach(() => {
    jest.clearAllMocks();
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'account-id',
      tipo: 'PROFISSIONAL',
      profissionalId: 'professional-id',
      vinculoId: 'link-id',
      tenantId: 'tenant-id',
      papel: 'ATENDENTE',
      tipoTenant: 'UNIDADE',
    });
    prisma.contaProfissional.findUnique.mockResolvedValue({
      profissionalId: 'professional-id',
      status: 'ATIVA',
    });
    prisma.vinculoProfissional.findFirst.mockResolvedValue({
      papel: 'ATENDENTE',
      tenant: { tipo: 'UNIDADE' },
    });
  });

  it('revalidates active account and link, then attaches the scoped principal', async () => {
    const { context, request } = createContext();

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(prisma.contaProfissional.findUnique).toHaveBeenCalled();
    expect(prisma.vinculoProfissional.findFirst).toHaveBeenCalled();
    expect(request.principal).toEqual({
      tipo: 'PROFISSIONAL',
      sub: 'account-id',
      profissionalId: 'professional-id',
      vinculo: {
        id: 'link-id',
        tenantId: 'tenant-id',
        papel: 'ATENDENTE',
        tipoTenant: 'UNIDADE',
      },
    });
  });

  it('rejects a token when its professional link has been revoked', async () => {
    const { context } = createContext();
    prisma.vinculoProfissional.findFirst.mockResolvedValue(null);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
