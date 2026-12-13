import { Controller, Get } from '@nestjs/common';
import { GradingService } from './grading.service';

@Controller('grading')
export class GradingController {
  constructor(private readonly gradingService: GradingService) {}

  @Get('status')
  getStatus() {
    return this.gradingService.getModuleInfo();
  }
}
