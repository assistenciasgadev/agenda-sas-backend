import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CidadaoService {
  constructor(private readonly prisma: PrismaService) {}

  buscarPorId(id: string) {
    return this.prisma.cidadao.findUnique({
      where: { id },
      select: {
        id: true,
        emailContato: true,
        telefoneContato: true,
        pessoa: {
          select: {
            id: true,
            nomeCompleto: true,
            dataNascimento: true,
          },
        },
      },
    });
  }
}
