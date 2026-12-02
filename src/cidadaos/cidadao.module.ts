import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { CidadaoController } from './cidadao.controller';
import { CidadaoService } from './cidadao.service';

@Module({
  imports: [PrismaModule, AuthModule],
  providers: [CidadaoService],
  controllers: [CidadaoController],
  exports: [CidadaoService],
})
export class CidadaoModule {}
