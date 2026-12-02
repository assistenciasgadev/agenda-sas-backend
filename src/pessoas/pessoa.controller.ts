import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from '../auth/decorators/current-principal.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { PrincipalAutenticado } from '../auth/auth.types';
import { CriarCidadaoDto } from './dto/criar-cidadao.dto';
import { PessoaService } from './pessoa.service';

@Controller('pessoas')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('Pessoas')
@ApiBearerAuth()
export class PessoaController {
  constructor(private readonly pessoaService: PessoaService) {}

  @Get('me')
  @Roles('CIDADAO')
  async buscarMinhaIdentidade(
    @CurrentPrincipal() principal: PrincipalAutenticado,
  ) {
    if (principal.tipo !== 'CIDADAO') {
      throw new ForbiddenException(
        'Esta rota está disponível somente na sessão do cidadão',
      );
    }

    const pessoa = await this.pessoaService.buscarPorCidadaoId(
      principal.cidadaoId,
    );
    if (!pessoa) {
      throw new NotFoundException('Perfil de cidadão não encontrado');
    }

    return pessoa;
  }

  @Get('cpf/:cpf')
  @Roles('ADMIN_UNIDADE', 'ATENDENTE')
  async buscarPorCpf(@Param('cpf') cpf: string) {
    const pessoa = await this.pessoaService.buscarPorCpf(cpf);
    if (!pessoa) {
      throw new NotFoundException('Pessoa não encontrada');
    }

    return pessoa;
  }

  @Post('cidadaos')
  @Roles('ADMIN_UNIDADE', 'ATENDENTE')
  criarCidadaoParaAtendimento(@Body() dto: CriarCidadaoDto) {
    return this.pessoaService.criarOuObterCidadao({
      nomeCompleto: dto.nomeCompleto,
      cpf: dto.cpf,
      dataNascimento: dto.dataNascimento
        ? new Date(`${dto.dataNascimento}T00:00:00.000Z`)
        : null,
    });
  }
}
