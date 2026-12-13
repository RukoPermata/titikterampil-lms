import { IsBoolean } from 'class-validator';

/** Data input untuk mengaktifkan atau mencabut status Member siswa. */
export class UpdateMemberDto {
  @IsBoolean({ message: 'Status isMember harus berupa boolean.' })
  isMember: boolean;
}
