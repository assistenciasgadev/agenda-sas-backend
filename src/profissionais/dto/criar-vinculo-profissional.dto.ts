import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { PapelProfissional } from '../../auth/auth.types';

const PAPEIS_PROFISSIONAL: PapelProfissional[] = [
  'GESTOR',
  'ADMIN_UNIDADE',
  'ATENDENTE',
];

export class CriarVinculoProfissionalDto {
  @ApiPropertyOptional({ example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @ApiProperty({ enum: PAPEIS_PROFISSIONAL, example: 'ATENDENTE' })
  @IsIn(PAPEIS_PROFISSIONAL)
  papel!: PapelProfissional;
}
