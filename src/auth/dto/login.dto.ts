import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  cpf!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(1024)
  password!: string;
}
