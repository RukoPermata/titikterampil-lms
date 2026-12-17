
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

import { QuestionsService } from './questions.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';

@Controller('questions')
export class QuestionsController {
  constructor(
    private readonly questionsService: QuestionsService,
  ) { }

  // Status modul
  @Get('status')
  getStatus() {
    return this.questionsService.getModuleInfo();
  }

  // Mengambil soal berdasarkan subtes
  @Get('subtests/:subtestId')
  findBySubtest(
    @Param('subtestId', ParseIntPipe) subtestId: number,
  ) {
    return this.questionsService.findBySubtest(subtestId);
  }

  // Menambahkan soal ke subtes
  @Post('subtests/:subtestId')
  addToSubtest(
    @Param('subtestId', ParseIntPipe) subtestId: number,
    @Body('questionIds') questionIds: number[],
  ) {
    return this.questionsService.addToSubtest(
      subtestId,
      questionIds,
    );
  }

  // Melepas soal dari subtes
  @Delete('subtests/:subtestId/:questionId')
  removeFromSubtest(
    @Param('subtestId', ParseIntPipe) subtestId: number,
    @Param('questionId', ParseIntPipe) questionId: number,
  ) {
    return this.questionsService.removeFromSubtest(
      subtestId,
      questionId,
    );
  }

  // Mengambil seluruh soal
  @Get()
  findAll() {
    return this.questionsService.findAll();
  }

  // Mengambil detail soal
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.questionsService.findOne(id);
  }

  // Menambahkan soal
  @Post()
  create(@Body() dto: CreateQuestionDto) {
    return this.questionsService.create(dto);
  }

  // Memperbarui soal
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateQuestionDto,
  ) {
    return this.questionsService.update(id, dto);
  }

  // Menghapus soal
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.questionsService.remove(id);
  }
}
