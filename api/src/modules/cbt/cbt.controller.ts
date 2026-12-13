import { Controller, Get } from '@nestjs/common';
import { CbtService } from './cbt.service';

@Controller('cbt')
export class CbtController {
  constructor(private readonly cbtService: CbtService) {}

  @Get('status')
  getStatus() {
    return this.cbtService.getModuleInfo();
  }
}
