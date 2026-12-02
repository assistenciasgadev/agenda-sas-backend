import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { ProfissionalController } from './profissional.controller';
import { ProfissionalService } from './profissional.service';

@Module({
  imports: [PrismaModule, AuthModule],
  providers: [ProfissionalService],
  controllers: [ProfissionalController],
  exports: [ProfissionalService],
})
export class ProfissionalModule {}
