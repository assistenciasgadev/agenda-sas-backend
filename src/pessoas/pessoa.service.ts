import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface CriarPessoaInput {
  nomeCompleto: string;
  cpf?: string | null;
  dataNascimento?: Date | null;
}

@Injectable()
export class PessoaService {
  constructor(private readonly prisma: PrismaService) {}

  async criar(input: CriarPessoaInput) {
    const { nomeCompleto, cpf, dataNascimento } = this.prepararDados(input);

    try {
      return await this.prisma.pessoa.create({
        data: { nomeCompleto, cpf, dataNascimento },
        select: {
          id: true,
          nomeCompleto: true,
          dataNascimento: true,
        },
      });
    } catch (error) {
      if (cpf && this.isUniqueConstraintViolation(error)) {
        throw new ConflictException('CPF já cadastrado');
      }

      throw error;
    }
  }

  async buscarPorCpf(cpf: string) {
    const cpfNormalizado = this.normalizarCpfOpcional(cpf);
    if (!cpfNormalizado) {
      throw new BadRequestException('CPF inválido');
    }

    return this.prisma.pessoa.findUnique({
      where: { cpf: cpfNormalizado },
      select: {
        id: true,
        nomeCompleto: true,
        dataNascimento: true,
      },
    });
  }

  async buscarPorId(id: string) {
    return this.prisma.pessoa.findUnique({
      where: { id },
      select: {
        id: true,
        nomeCompleto: true,
        dataNascimento: true,
      },
    });
  }

  async buscarPorCidadaoId(cidadaoId: string) {
    const cidadao = await this.prisma.cidadao.findUnique({
      where: { id: cidadaoId },
      select: {
        id: true,
        pessoa: {
          select: {
            id: true,
            nomeCompleto: true,
            dataNascimento: true,
          },
        },
      },
    });

    if (!cidadao) {
      return null;
    }

    return {
      cidadaoId: cidadao.id,
      ...cidadao.pessoa,
    };
  }

  async criarOuObterCidadao(input: CriarPessoaInput) {
    const dados = this.prepararDados(input);
    const select = {
      id: true,
      nomeCompleto: true,
      dataNascimento: true,
      cidadao: { select: { id: true } },
    } as const;

    try {
      return await this.prisma.$transaction(async (transaction) => {
        const existente = dados.cpf
          ? await transaction.pessoa.findUnique({
              where: { cpf: dados.cpf },
              select,
            })
          : null;

        if (!existente) {
          const pessoa = await transaction.pessoa.create({
            data: {
              nomeCompleto: dados.nomeCompleto,
              cpf: dados.cpf,
              dataNascimento: dados.dataNascimento,
              cidadao: { create: {} },
            },
            select,
          });

          if (!pessoa.cidadao) {
            throw new InternalServerErrorException(
              'Falha ao criar o perfil de cidadão',
            );
          }

          return {
            id: pessoa.id,
            nomeCompleto: pessoa.nomeCompleto,
            dataNascimento: pessoa.dataNascimento,
            cidadaoId: pessoa.cidadao.id,
          };
        }

        const cidadao =
          existente.cidadao ??
          (await transaction.cidadao.create({
            data: { pessoaId: existente.id },
            select: { id: true },
          }));

        return {
          id: existente.id,
          nomeCompleto: existente.nomeCompleto,
          dataNascimento: existente.dataNascimento,
          cidadaoId: cidadao.id,
        };
      });
    } catch (error) {
      if (dados.cpf && this.isUniqueConstraintViolation(error)) {
        throw new ConflictException(
          'Cadastro concorrente detectado; pesquise novamente pelo CPF',
        );
      }

      throw error;
    }
  }

  private prepararDados(input: CriarPessoaInput) {
    const nomeCompleto = input.nomeCompleto.trim();
    if (!nomeCompleto || nomeCompleto.length > 160) {
      throw new BadRequestException(
        'Nome completo deve ter entre 1 e 160 caracteres',
      );
    }

    const cpf = this.normalizarCpfOpcional(input.cpf);
    const dataNascimento = input.dataNascimento ?? null;
    if (
      dataNascimento &&
      (!(dataNascimento instanceof Date) ||
        Number.isNaN(dataNascimento.getTime()))
    ) {
      throw new BadRequestException('Data de nascimento inválida');
    }

    return { nomeCompleto, cpf, dataNascimento };
  }

  private normalizarCpfOpcional(cpf?: string | null): string | null {
    if (cpf == null || cpf.trim() === '') {
      return null;
    }

    const valor = cpf.trim();
    if (!/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(valor)) {
      throw new BadRequestException('CPF deve conter 11 dígitos');
    }

    return valor.replace(/\D/g, '');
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
