import {
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { PrincipalAutenticado } from '../auth/auth.types';
import { CidadaoService } from './cidadao.service';

@Controller('cidadaos')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('Cidadãos')
@ApiBearerAuth()
export class CidadaoController {
  constructor(private readonly cidadaoService: CidadaoService) {}

  @Get('me')
  @Roles('CIDADAO')
  async buscarMeuPerfil(@CurrentPrincipal() principal: PrincipalAutenticado) {
    if (principal.tipo !== 'CIDADAO') {
      throw new ForbiddenException(
        'Esta rota está disponível somente na sessão do cidadão',
      );
    }

    const cidadao = await this.cidadaoService.buscarPorId(principal.cidadaoId);
    if (!cidadao) {
      throw new NotFoundException('Perfil de cidadão não encontrado');
    }

    return cidadao;
  }
}
