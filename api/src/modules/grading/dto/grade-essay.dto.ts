import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

/** Data input untuk menyimpan nilai dan evaluasi esai oleh pengajar. */
export class GradeEssayDto {
  @IsInt({ message: 'Nilai harus berupa bilangan bulat.' })
  @Min(0, { message: 'Nilai tidak boleh kurang dari 0.' })
  score: number;

  @IsOptional()
  @IsString({ message: 'Catatan evaluasi harus berupa teks.' })
  @MaxLength(2000, {
    message: 'Catatan evaluasi maksimal 2000 karakter.',
  })
  feedback?: string;

  @IsOptional()
  @IsUUID('4', { message: 'ID pengajar harus berupa UUID valid.' })
  gradedBy?: string;
}
