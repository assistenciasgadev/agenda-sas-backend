import { hash } from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required to run the seed`);
  }
  return value;
}

async function seed() {
  const connectionString = requiredEnv('DATABASE_URL');
  const nomeCompleto = requiredEnv('SEED_GESTOR_NOME');
  const cpfInput = requiredEnv('SEED_GESTOR_CPF');
  const password = process.env.SEED_GESTOR_SENHA;
  const codigoSecretaria =
    process.env.SEED_SECRETARIA_CODIGO?.trim() || 'SECRETARIA_SAS';
  const nomeSecretaria =
    process.env.SEED_SECRETARIA_NOME?.trim() || 'Secretaria SAS';
  const matricula = process.env.SEED_GESTOR_MATRICULA?.trim() || null;

  const cpf = cpfInput.replace(/\D/g, '');
  if (!/^\d{11}$/.test(cpf)) {
    throw new Error('SEED_GESTOR_CPF must contain 11 digits');
  }
  if (nomeCompleto.length > 160) {
    throw new Error('SEED_GESTOR_NOME must be at most 160 characters');
  }
  if (!password || password.length < 4) {
    throw new Error('SEED_GESTOR_SENHA must contain at least 12 characters');
  }
  if (codigoSecretaria.length > 40 || nomeSecretaria.length > 160) {
    throw new Error('Seed secretaria code or name exceeds the allowed length');
  }
  if (matricula && matricula.length > 60) {
    throw new Error('SEED_GESTOR_MATRICULA must be at most 60 characters');
  }

  const senhaHash = await hash(password);
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    const seeded = await prisma.$transaction(async (transaction) => {
      const tenant = await transaction.tenant.upsert({
        where: { codigo: codigoSecretaria },
        update: {},
        create: {
          codigo: codigoSecretaria,
          nome: nomeSecretaria,
          tipo: 'SECRETARIA',
        },
        select: {
          id: true,
          tipo: true,
          status: true,
        },
      });

      if (tenant.tipo !== 'SECRETARIA' || tenant.status !== 'ATIVO') {
        throw new Error(
          'Seed tenant must be an active SECRETARIA; check SEED_SECRETARIA_CODIGO',
        );
      }

      const pessoa = await transaction.pessoa.upsert({
        where: { cpf },
        update: {},
        create: {
          nomeCompleto,
          cpf,
        },
        select: { id: true },
      });

      const profissional = await transaction.profissional.upsert({
        where: { pessoaId: pessoa.id },
        update: {},
        create: {
          pessoaId: pessoa.id,
          matricula,
        },
        select: { id: true },
      });

      const conta = await transaction.contaProfissional.upsert({
        where: { profissionalId: profissional.id },
        update: {},
        create: {
          profissionalId: profissional.id,
          senhaHash,
          verificadoEm: new Date(),
        },
        select: {
          id: true,
          status: true,
        },
      });

      if (conta.status !== 'ATIVA') {
        throw new Error('Existing professional account is blocked');
      }

      const vinculo = await transaction.vinculoProfissional.upsert({
        where: {
          profissionalId_tenantId_papel: {
            profissionalId: profissional.id,
            tenantId: tenant.id,
            papel: 'GESTOR',
          },
        },
        update: {},
        create: {
          profissionalId: profissional.id,
          tenantId: tenant.id,
          papel: 'GESTOR',
        },
        select: {
          id: true,
          status: true,
          inicioEm: true,
          fimEm: true,
        },
      });

      const now = new Date();
      if (
        vinculo.status !== 'ATIVO' ||
        vinculo.inicioEm > now ||
        (vinculo.fimEm !== null && vinculo.fimEm <= now)
      ) {
        throw new Error('Existing gestor link is not currently active');
      }

      return { professionalId: profissional.id, linkId: vinculo.id };
    });

    console.info('Gestor seed completed:', seeded);
  } finally {
    await prisma.$disconnect();
  }
}

seed().catch((error: unknown) => {
  console.error('Gestor seed failed:', error);
  process.exitCode = 1;
});
