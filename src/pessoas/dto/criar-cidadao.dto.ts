import {
  IsDateString,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CriarCidadaoDto {
  @IsString()
  @MaxLength(160)
  nomeCompleto!: string;

  @IsOptional()
  @IsString()
  cpf?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  dataNascimento?: string;
}
