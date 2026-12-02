import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class CriarProfissionalDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  nomeCompleto!: string;

  @IsString()
  cpf!: string;

  @IsOptional()
  @IsDateString({ strict: true })
  dataNascimento?: string;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  matricula?: string;
}
