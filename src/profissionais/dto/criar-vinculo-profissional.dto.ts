import { IsIn, IsOptional, IsUUID } from 'class-validator';
import type { PapelProfissional } from '../../auth/auth.types';

const PAPEIS_PROFISSIONAL: PapelProfissional[] = [
  'GESTOR',
  'ADMIN_UNIDADE',
  'ATENDENTE',
];

export class CriarVinculoProfissionalDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @IsIn(PAPEIS_PROFISSIONAL)
  papel!: PapelProfissional;
}
