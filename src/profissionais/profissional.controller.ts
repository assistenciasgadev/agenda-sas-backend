import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { PrincipalAutenticado } from '../auth/auth.types';
import { CriarProfissionalDto } from './dto/criar-profissional.dto';
import { CriarVinculoProfissionalDto } from './dto/criar-vinculo-profissional.dto';
import { ListarProfissionaisQueryDto } from './dto/listar-profissionais-query.dto';
import { ProfissionalService } from './profissional.service';

@Controller('profissionais')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('Profissionais')
@ApiBearerAuth()
export class ProfissionalController {
  constructor(private readonly profissionalService: ProfissionalService) {}

  @Get('me')
  @Roles('PROFISSIONAL')
  async buscarMeuPerfil(@CurrentPrincipal() principal: PrincipalAutenticado) {
    if (principal.tipo !== 'PROFISSIONAL') {
      throw new ForbiddenException(
        'Esta rota está disponível somente na sessão do profissional',
      );
    }

    const profissional = await this.profissionalService.buscarPorId(
      principal.profissionalId,
    );
    if (!profissional) {
      throw new NotFoundException('Perfil profissional não encontrado');
    }

    return profissional;
  }

  @Get()
  @Roles('GESTOR', 'ADMIN_UNIDADE')
  listar(
    @CurrentPrincipal() principal: PrincipalAutenticado,
    @Query() filtros: ListarProfissionaisQueryDto,
  ) {
    return this.profissionalService.listar(principal, filtros);
  }

  @Post()
  @Roles('GESTOR', 'ADMIN_UNIDADE')
  criar(@Body() dto: CriarProfissionalDto) {
    return this.profissionalService.criar(dto);
  }

  @Post(':profissionalId/vinculos')
  @Roles('GESTOR', 'ADMIN_UNIDADE')
  criarVinculo(
    @CurrentPrincipal() principal: PrincipalAutenticado,
    @Param('profissionalId', ParseUUIDPipe) profissionalId: string,
    @Body() dto: CriarVinculoProfissionalDto,
  ) {
    return this.profissionalService.criarVinculo(
      principal,
      profissionalId,
      dto,
    );
  }
}
