import { IsIn, IsOptional, IsString } from 'class-validator';

export const ALLOWED_GRADING_STATUSES = ['Perlu Dinilai', 'Selesai'] as const;
export type GradingStatus = (typeof ALLOWED_GRADING_STATUSES)[number];

/** Query filter opsional untuk daftar penilaian esai. */
export class QueryGradingDto {
  @IsOptional()
  @IsIn(ALLOWED_GRADING_STATUSES, {
    message: 'Status harus salah satu dari "Perlu Dinilai" atau "Selesai".',
  })
  status?: GradingStatus;

  @IsOptional()
  @IsString()
  q?: string;
}
