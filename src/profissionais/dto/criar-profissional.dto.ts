import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CriarProfissionalDto {
  @ApiProperty({ example: 'Joao da Silva' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  nomeCompleto!: string;

  @ApiProperty({ example: '52998224725' })
  @IsString()
  cpf!: string;

  @ApiPropertyOptional({ example: '1985-08-20' })
  @IsOptional()
  @IsDateString({ strict: true })
  dataNascimento?: string;

  @ApiPropertyOptional({ example: 'MAT-2024-001' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  matricula?: string;
}
