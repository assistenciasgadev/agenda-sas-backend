import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { PrincipalAutenticado } from '../auth/auth.types';
import { AtualizarUnidadeDto } from './dto/atualizar-unidade.dto';
import { AlterarStatusUnidadeDto } from './dto/alterar-status-unidade.dto';
import { CriarUnidadeDto } from './dto/criar-unidade.dto';
import { UnidadeService } from './unidade.service';

@Controller('unidades')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('Unidades')
@ApiBearerAuth()
export class UnidadeController {
  constructor(private readonly unidadeService: UnidadeService) {}

  @Get()
  @Roles('GESTOR', 'ADMIN_UNIDADE')
  listar(@CurrentPrincipal() principal: PrincipalAutenticado) {
    return this.unidadeService.listar(principal);
  }

  @Get(':unidadeId')
  @Roles('GESTOR', 'ADMIN_UNIDADE')
  buscarPorId(
    @CurrentPrincipal() principal: PrincipalAutenticado,
    @Param('unidadeId', ParseUUIDPipe) unidadeId: string,
  ) {
    return this.unidadeService.buscarPorId(principal, unidadeId);
  }

  @Post()
  @Roles('GESTOR')
  criar(
    @CurrentPrincipal() principal: PrincipalAutenticado,
    @Body() dto: CriarUnidadeDto,
  ) {
    return this.unidadeService.criar(principal, dto);
  }

  @Patch(':unidadeId')
  @Roles('GESTOR')
  atualizar(
    @CurrentPrincipal() principal: PrincipalAutenticado,
    @Param('unidadeId', ParseUUIDPipe) unidadeId: string,
    @Body() dto: AtualizarUnidadeDto,
  ) {
    return this.unidadeService.atualizar(principal, unidadeId, dto);
  }

  @Patch(':unidadeId/status')
  @Roles('GESTOR')
  alterarStatus(
    @CurrentPrincipal() principal: PrincipalAutenticado,
    @Param('unidadeId', ParseUUIDPipe) unidadeId: string,
    @Body() dto: AlterarStatusUnidadeDto,
  ) {
    return this.unidadeService.alterarStatus(principal, unidadeId, dto);
  }
}
