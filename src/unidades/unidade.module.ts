import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { UnidadeController } from './unidade.controller';
import { UnidadeService } from './unidade.service';

@Module({
  imports: [PrismaModule, AuthModule],
  providers: [UnidadeService],
  controllers: [UnidadeController],
  exports: [UnidadeService],
})
export class UnidadeModule {}
