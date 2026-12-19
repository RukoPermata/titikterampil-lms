import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  AuthGuard,
  type AuthenticatedUser,
  CurrentUser,
  Roles,
  RolesGuard,
} from '../../common/auth';
import { GradeEssayDto } from './dto/grade-essay.dto';
import { QueryGradingDto } from './dto/query-grading.dto';
import { UpdateMemberDto } from './dto/update-member.dto';
import { GradingService } from './grading.service';

@Controller('grading')
@UseGuards(AuthGuard, RolesGuard)
@Roles('teacher', 'admin')
export class GradingController {
  constructor(private readonly gradingService: GradingService) {}

  @Get('status')
  getStatus() {
    return this.gradingService.getModuleInfo();
  }

  @Get('stats')
  getStats() {
    return this.gradingService.getTeacherStats();
  }

  @Get('members')
  findMembers(@Query('q') q?: string) {
    return this.gradingService.findStudentsForMembership(q);
  }

  @Patch('members/:studentId')
  updateMember(
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Body() dto: UpdateMemberDto,
  ) {
    return this.gradingService.updateStudentMembership(studentId, dto.isMember);
  }

  @Get()
  findAll(@Query() query: QueryGradingDto) {
    return this.gradingService.findAllSubmissions(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.gradingService.findOneSubmission(id);
  }

  @Patch(':id')
  gradeSubmission(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: GradeEssayDto,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    return this.gradingService.gradeSubmission(id, dto, user?.id);
  }
}
