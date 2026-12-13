
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
} from '@nestjs/common';

import { TryoutsService } from './tryouts.service';
import { CreateTryoutDto } from './dto/create-tryout.dto';
import { UpdateTryoutDto } from './dto/update-tryout.dto';

@Controller('tryouts')
export class TryoutsController {
  constructor(
    private readonly tryoutsService: TryoutsService,
  ) {}

  @Get('status')
  getStatus() {
    return this.tryoutsService.getModuleInfo();
  }

  @Get()
  findAll() {
    return this.tryoutsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.tryoutsService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateTryoutDto) {
    return this.tryoutsService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTryoutDto,
  ) {
    return this.tryoutsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.tryoutsService.remove(id);
  }
}
