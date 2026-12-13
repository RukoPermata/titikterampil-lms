import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { VouchersController } from './vouchers.controller';
import { VouchersService } from './vouchers.service';

@Module({
  controllers: [PaymentsController, VouchersController],
  providers: [PaymentsService, VouchersService],
  exports: [PaymentsService, VouchersService],
})
export class PaymentsModule {}
