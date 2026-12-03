import { ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { PrincipalAutenticado } from '../auth/auth.types';
import { ProfissionalService } from './profissional.service';

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

describe('ProfissionalService listing', () => {
  let query: unknown;
  const prisma = {
    profissional: {
      findMany: jest.fn((args: unknown) => {
        query = args;
        return Promise.resolve([]);
      }),
    },
  };
  const service = new ProfissionalService(prisma as unknown as PrismaService);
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
    query = undefined;
  });

  it('filters by partial name and normalized CPF within the gestor scope', async () => {
    await service.listar(gestor, {
      nome: ' Maria ',
      cpf: '529.982.247-25',
    });

    expect(query).toMatchObject({
      where: {
        pessoa: {
          nomeCompleto: { contains: 'Maria', mode: 'insensitive' },
          cpf: '52998224725',
        },
        OR: [
          { vinculos: { none: {} } },
          {
            vinculos: {
              some: {
                tenant: {
                  OR: [
                    { id: 'secretariat-id', tipo: 'SECRETARIA' },
                    { parentId: 'secretariat-id', tipo: 'UNIDADE' },
                  ],
                },
              },
            },
          },
        ],
      },
    });
  });

  it('limits professional results to the admin selected unit', async () => {
    await service.listar(adminUnidade, {});

    expect(query).toMatchObject({
      where: {
        vinculos: {
          some: {
            tenant: {
              id: 'unit-id',
              tipo: 'UNIDADE',
            },
          },
        },
      },
    });
  });

  it('rejects callers without an authorized active professional link', () => {
    const citizen: PrincipalAutenticado = {
      tipo: 'CIDADAO',
      sub: 'citizen-account-id',
      cidadaoId: 'citizen-id',
    };

    expect(() => service.listar(citizen, {})).toThrow(ForbiddenException);
    expect(prisma.profissional.findMany).not.toHaveBeenCalled();
  });
});
