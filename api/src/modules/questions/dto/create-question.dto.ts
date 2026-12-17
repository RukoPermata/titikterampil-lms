
import {
    IsArray,
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Min,
    MinLength,
} from 'class-validator';

export class CreateQuestionDto {
    @IsIn([
        'multiple_choice',
        'multiple_select',
        'true_false',
        'essay',
    ])
    type!: string;

    @IsString()
    @MinLength(1)
    prompt!: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    options?: string[];

    @IsOptional()
    @IsInt()
    @Min(0)
    correctIndex?: number;

    @IsOptional()
    @IsArray()
    @IsInt({ each: true })
    correctIndices?: number[];

    @IsOptional()
    @IsInt()
    @Min(1)
    weight?: number;

    @IsOptional()
    @IsString()
    explanation?: string;
}
