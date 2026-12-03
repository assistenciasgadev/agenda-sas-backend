import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CriarCidadaoDto {
  @ApiProperty({ example: 'Maria da Silva' })
  @IsString()
  @MaxLength(160)
  nomeCompleto!: string;

  @ApiPropertyOptional({ example: '52998224725' })
  @IsOptional()
  @IsString()
  cpf?: string;

  @ApiPropertyOptional({ example: '1990-05-15' })
  @IsOptional()
  @IsDateString({ strict: true })
  dataNascimento?: string;
}
