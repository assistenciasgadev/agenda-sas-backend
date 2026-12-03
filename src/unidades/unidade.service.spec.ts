import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { PrincipalAutenticado } from '../auth/auth.types';
import { UnidadeService } from './unidade.service';

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

describe('UnidadeService', () => {
  let createdData: Record<string, unknown> | undefined;
  const prisma = {
    tenant: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn((args: { data: Record<string, unknown> }) => {
        createdData = args.data;
        return Promise.resolve({ id: 'new-unit-id' });
      }),
      update: jest.fn(),
    },
  };
  const service = new UnidadeService(prisma as unknown as PrismaService);
  const gestor: PrincipalAutenticado = {
    tipo: 'PROFISSIONAL',
    sub: 'account-id',
    profissionalId: 'professional-id',
    vinculo: {
      id: 'manager-link-id',
      tenantId: 'secretariat-id',
      papel: 'GESTOR',
      tipoTenant: 'SECRETARIA',
    },
  };
  const adminUnidade: PrincipalAutenticado = {
    tipo: 'PROFISSIONAL',
    sub: 'admin-account-id',
    profissionalId: 'admin-professional-id',
    vinculo: {
      id: 'unit-admin-link-id',
      tenantId: 'unit-id',
      papel: 'ADMIN_UNIDADE',
      tipoTenant: 'UNIDADE',
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    createdData = undefined;
  });

  it('lists only units under the selected secretariat for a gestor', async () => {
    prisma.tenant.findMany.mockResolvedValue([]);

    await service.listar(gestor);

    expect(prisma.tenant.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tipo: 'UNIDADE', parentId: 'secretariat-id' },
      }),
    );
  });

  it('limits an admin to the selected unit', async () => {
    prisma.tenant.findMany.mockResolvedValue([]);

    await service.listar(adminUnidade);

    expect(prisma.tenant.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tipo: 'UNIDADE', id: 'unit-id' },
      }),
    );
  });

  it('creates a unit under the gestor selected secretariat', async () => {
    prisma.tenant.findFirst.mockResolvedValue({ id: 'secretariat-id' });

    await service.criar(gestor, {
      codigo: '  CRAS_CENTRO ',
      nome: ' CRAS Centro ',
    });

    expect(prisma.tenant.create).toHaveBeenCalled();
    expect(createdData).toMatchObject({
      codigo: 'CRAS_CENTRO',
      nome: 'CRAS Centro',
      tipo: 'UNIDADE',
      parentId: 'secretariat-id',
    });
  });

  it('does not expose a unit outside the gestor secretariat', async () => {
    prisma.tenant.findFirst.mockResolvedValue(null);

    await expect(
      service.buscarPorId(gestor, 'unit-from-another-secretariat'),
    ).rejects.toThrow(NotFoundException);
  });

  it('does not allow an admin to create units', async () => {
    await expect(
      service.criar(adminUnidade, {
        codigo: 'CRAS_CENTRO',
        nome: 'CRAS Centro',
      }),
    ).rejects.toThrow(ForbiddenException);

    expect(prisma.tenant.create).not.toHaveBeenCalled();
  });
});
