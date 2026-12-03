import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { CidadaoModule } from './cidadaos/cidadao.module';
import { PrismaModule } from './prisma/prisma.module';
import { PessoaModule } from './pessoas/pessoa.module';
import { ProfissionalModule } from './profissionais/profissional.module';
import { UnidadeModule } from './unidades/unidade.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    PessoaModule,
    CidadaoModule,
    ProfissionalModule,
    UnidadeModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
