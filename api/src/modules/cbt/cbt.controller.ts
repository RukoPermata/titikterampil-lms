import {
  BadRequestException,
  Body,
  Controller,
  createParamDecorator,
  type ExecutionContext,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Put,
  UnauthorizedException,
} from '@nestjs/common';
import { Allow, IsInt, isUUID, Min } from 'class-validator';
import { CbtService, type Student } from './cbt.service';

// req.user hanya boleh diisi middleware autentikasi server. Jangan baca ID/jenjang dari header atau body.
const CurrentStudent = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Student => {
    const { user } = ctx
      .switchToHttp()
      .getRequest<{ user?: Student & { role: string } }>();
    if (!user || !isUUID(user.id)) throw new UnauthorizedException();
    if (
      user.role !== 'student' ||
      !['SD', 'SMP', 'SMA', 'Umum'].includes(user.level)
    )
      throw new ForbiddenException();
    return { id: user.id, level: user.level };
  },
);

class RevisionDto {
  @IsInt() @Min(0) revision!: number;
}
class AnswerDto extends RevisionDto {
  @Allow() value!: unknown; // Divalidasi sesuai tipe soal dari snapshot, bukan dari browser.
}

function packageId(id: number) {
  if (id <= 0 || id > 2147483647)
    throw new BadRequestException('ID paket tidak valid.');
  return id;
}

@Controller('cbt')
export class CbtController {
  constructor(private readonly cbtService: CbtService) {}

  @Get('status')
  getStatus() {
    return this.cbtService.getModuleInfo();
  }

  @Post('tryouts/:id/attempts')
  @HttpCode(200)
  start(
    @CurrentStudent() student: Student,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.cbtService.start(student, packageId(id));
  }

  @Get('attempts')
  history(@CurrentStudent() student: Student) {
    return this.cbtService.history(student);
  }

  @Get('attempts/:id')
  read(
    @CurrentStudent() student: Student,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.cbtService.read(student, id);
  }

  @Put('attempts/:id/answers/:number')
  answer(
    @CurrentStudent() student: Student,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('number', ParseIntPipe) number: number,
    @Body() dto: AnswerDto,
  ) {
    return this.cbtService.answer(student, id, number, dto.revision, dto.value);
  }

  @Post('attempts/:id/next')
  @HttpCode(200)
  next(
    @CurrentStudent() student: Student,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RevisionDto,
  ) {
    return this.cbtService.next(student, id, dto.revision);
  }

  @Post('attempts/:id/submit')
  @HttpCode(200)
  submit(
    @CurrentStudent() student: Student,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RevisionDto,
  ) {
    return this.cbtService.submit(student, id, dto.revision);
  }

  @Get('tryouts/:id/leaderboard')
  leaderboard(
    @CurrentStudent() student: Student,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.cbtService.leaderboard(student, packageId(id));
  }
}
