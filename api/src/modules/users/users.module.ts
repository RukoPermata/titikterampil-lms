import { Module } from '@nestjs/common';
import { AdminSummaryController } from './admin-summary.controller';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController, AdminSummaryController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
