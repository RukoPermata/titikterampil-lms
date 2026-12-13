import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Min,
} from 'class-validator';

export class UpdateVoucherDto {
  @IsOptional()
  @IsString()
  @Length(3, 20)
  @Matches(/^[A-Za-z0-9_-]+$/, {
    message:
      'Kode voucher hanya boleh berisi huruf, angka, tanda strip (-), atau garis bawah (_).',
  })
  code?: string;

  @IsOptional()
  @IsString()
  @Length(3, 100)
  title?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  quota?: number;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Format tanggal masa berlaku harus YYYY-MM-DD.',
  })
  validUntil?: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  applicablePackages?: string[];

  @IsOptional()
  @IsIn(['Aktif', 'Nonaktif', 'Habis'])
  status?: 'Aktif' | 'Nonaktif' | 'Habis';
}
