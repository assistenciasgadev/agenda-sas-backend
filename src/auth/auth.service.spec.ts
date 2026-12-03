import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hash } from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

describe('AuthService', () => {
  const password = 'SenhaSegura123!';
  const cpf = '52998224725';
  let senhaHash: string;

  const prisma = {
    contaCidadao: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    contaProfissional: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };
  const jwtService = {
    signAsync: jest.fn().mockResolvedValue('access-token'),
  };
  const service = new AuthService(
    prisma as unknown as PrismaService,
    jwtService as unknown as JwtService,
  );

  beforeAll(async () => {
    senhaHash = await hash(password);
  });

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.contaCidadao.findFirst.mockResolvedValue({
      id: 'citizen-account-id',
      cidadaoId: 'citizen-id',
      senhaHash,
      status: 'ATIVA',
      cidadao: { pessoa: { nomeCompleto: 'Maria da Silva' } },
    });
    prisma.contaProfissional.findFirst.mockResolvedValue({
      id: 'professional-account-id',
      profissionalId: 'professional-id',
      senhaHash,
      status: 'ATIVA',
      profissional: {
        pessoa: { nomeCompleto: 'Joao da Silva' },
        vinculos: [],
      },
    });
  });

  it('authenticates a citizen using the stored Argon2 hash', async () => {
    await expect(
      service.loginCidadao({ cpf, password }),
    ).resolves.toMatchObject({
      accessToken: 'access-token',
      tokenType: 'Bearer',
    });
  });

  it('authenticates a professional using the stored Argon2 hash', async () => {
    await expect(
      service.loginProfissional({ cpf, password }),
    ).resolves.toMatchObject({
      accessToken: 'access-token',
      tokenType: 'Bearer',
    });
  });

  it('rejects a professional login with an incorrect password', async () => {
    await expect(
      service.loginProfissional({ cpf, password: 'wrong-password' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
