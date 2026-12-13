import { Controller, Get } from '@nestjs/common';
import { TryoutsService } from './tryouts.service';

@Controller('tryouts')
export class TryoutsController {
  constructor(private readonly tryoutsService: TryoutsService) {}

  @Get('status')
  getStatus() {
    return this.tryoutsService.getModuleInfo();
  }
}
