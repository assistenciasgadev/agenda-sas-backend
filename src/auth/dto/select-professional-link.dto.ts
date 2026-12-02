import { IsUUID } from 'class-validator';

export class SelectProfessionalLinkDto {
  @IsUUID()
  vinculoId!: string;
}
