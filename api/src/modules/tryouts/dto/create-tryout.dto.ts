
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

export class CreateTryoutDto {
  @IsString()
  @MinLength(3)
  title!: string;

  @IsString()
  @IsIn(['SD', 'SMP', 'SMA', 'Umum'])
  level!: string;

  @Transform(({ value }) => String(value))
  @IsString()
  grade!: string;

  @IsString()
  @MinLength(2)
  subject!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  activePeriod?: string;

  @IsInt()
  @Min(1)
  durationMinutes!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsBoolean()
  isFree?: boolean;

  @IsOptional()
  @IsIn(['draft', 'published', 'archived'])
  status?: string;
}
