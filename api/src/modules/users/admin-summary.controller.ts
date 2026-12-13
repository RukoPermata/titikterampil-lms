import { Controller, Get } from '@nestjs/common';
import { UsersService } from './users.service';

/** Endpoint ringkasan eksekutif Dashboard Admin (Layar 22). PIC: Rayazka Aris. */
@Controller('admin')
export class AdminSummaryController {
  constructor(private readonly usersService: UsersService) {}

  /** @returns {Promise<Object>} Ringkasan statistik admin dari database. */
  @Get('summary')
  getSummary() {
    return this.usersService.getAdminSummary();
  }
}
