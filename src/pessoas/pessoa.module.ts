import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { PessoaController } from './pessoa.controller';
import { PessoaService } from './pessoa.service';

@Module({
  imports: [PrismaModule, AuthModule],
  providers: [PessoaService],
  controllers: [PessoaController],
  exports: [PessoaService],
})
export class PessoaModule {}
