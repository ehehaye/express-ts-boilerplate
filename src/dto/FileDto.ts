import { IsNotEmpty, IsString, IsNumber, IsOptional, MaxLength, Min, Max } from 'class-validator';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export class FileDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  originalname!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  filename!: string;

  @IsNotEmpty()
  @IsString()
  @MaxLength(127)
  mimetype!: string;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  description?: string;

  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  path!: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  @Max(MAX_FILE_SIZE)
  size!: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  category?: string;
}
