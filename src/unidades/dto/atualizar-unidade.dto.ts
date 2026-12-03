import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class AtualizarUnidadeDto {
  @ApiPropertyOptional({ example: 'CRAS_CENTRO' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  codigo?: string;

  @ApiPropertyOptional({ example: 'CRAS Centro' })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  nome?: string;

  @ApiPropertyOptional({
    example: 'Rua das Flores, 100',
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  endereco?: string | null;

  @ApiPropertyOptional({ example: '(11) 3333-4444', nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  telefone?: string | null;
}
