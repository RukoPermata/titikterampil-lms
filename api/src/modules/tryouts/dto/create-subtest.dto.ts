
import {
    IsInt,
    IsOptional,
    IsString,
    Min,
    MinLength,
} from 'class-validator';

export class CreateSubtestDto {
    @IsString()
    @MinLength(2)
    title!: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsInt()
    @Min(1)
    durationMinutes!: number;

    @IsOptional()
    @IsInt()
    @Min(1)
    sortOrder?: number;
}
