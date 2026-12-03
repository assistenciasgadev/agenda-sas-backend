import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

const STATUS_UNIDADE = ['ATIVO', 'INATIVO'] as const;

export class AlterarStatusUnidadeDto {
  @ApiProperty({ enum: STATUS_UNIDADE, example: 'INATIVO' })
  @IsIn(STATUS_UNIDADE)
  status!: (typeof STATUS_UNIDADE)[number];
}
