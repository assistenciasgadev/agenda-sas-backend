import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentPrincipal } from './decorators/current-principal.decorator';
import { Roles } from './decorators/roles.decorator';
import { SelectProfessionalLinkDto } from './dto/select-professional-link.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { LoginDto } from './dto/login.dto';
import { AuthService } from './auth.service';
import type { PrincipalAutenticado } from './auth.types';

@Controller('auth')
@ApiTags('Autenticação')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('cidadao/login')
  @HttpCode(HttpStatus.OK)
  loginCidadao(@Body() loginDto: LoginDto) {
    return this.authService.loginCidadao(loginDto);
  }

  @Post('profissional/login')
  @HttpCode(HttpStatus.OK)
  loginProfissional(@Body() loginDto: LoginDto) {
    return this.authService.loginProfissional(loginDto);
  }

  @Post('profissional/vinculo')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PROFISSIONAL')
  @ApiBearerAuth()
  selecionarVinculo(
    @CurrentPrincipal() principal: PrincipalAutenticado,
    @Body() dto: SelectProfessionalLinkDto,
  ) {
    return this.authService.selecionarVinculo(principal, dto.vinculoId);
  }
}
