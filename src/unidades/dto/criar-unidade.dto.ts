import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CriarUnidadeDto {
  @ApiProperty({ example: 'CRAS_CENTRO' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  codigo!: string;

  @ApiProperty({ example: 'CRAS Centro' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  nome!: string;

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
