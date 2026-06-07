import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import {
  CreateExamAttemptDto,
  ExamHistoryQueryDto,
  SubmitStudentAnswerDto,
} from './dto/exam-attempt.dto.js';
import { ExamsService } from './exams.service.js';

@ApiTags('Exams')
@ApiBearerAuth()
@Controller('exams')
export class ExamsController {
  constructor(
    @Inject(ExamsService)
    private readonly examsService: ExamsService,
  ) {}

  @Post('attempts')
  @Permissions('exams.take')
  @ApiOkResponse({ description: 'Creates a training or exam attempt.' })
  createAttempt(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateExamAttemptDto,
  ) {
    return this.examsService.createAttempt(user, dto);
  }

  @Get('attempts/:attemptId')
  @Permissions('exams.read.self')
  getAttempt(
    @CurrentUser() user: AuthenticatedUser,
    @Param('attemptId') attemptId: string,
  ) {
    return this.examsService.getAttempt(user, attemptId);
  }

  @Post('attempts/:attemptId/answers')
  @Permissions('exams.take')
  submitAnswer(
    @CurrentUser() user: AuthenticatedUser,
    @Param('attemptId') attemptId: string,
    @Body() dto: SubmitStudentAnswerDto,
  ) {
    return this.examsService.submitAnswer(user, attemptId, dto);
  }

  @Post('attempts/:attemptId/finish')
  @Permissions('exams.take')
  finishAttempt(
    @CurrentUser() user: AuthenticatedUser,
    @Param('attemptId') attemptId: string,
  ) {
    return this.examsService.finishAttempt(user, attemptId);
  }

  @Get('attempts/:attemptId/result')
  @Permissions('exams.read.self')
  getResult(
    @CurrentUser() user: AuthenticatedUser,
    @Param('attemptId') attemptId: string,
  ) {
    return this.examsService.getResult(user, attemptId);
  }

  @Get('history')
  @Permissions('exams.read.self')
  getHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ExamHistoryQueryDto,
  ) {
    return this.examsService.getHistory(user, query);
  }

  @Get('wrong-answers')
  @Permissions('wrong_answers.read.self')
  getWrongAnswers(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ExamHistoryQueryDto,
  ) {
    return this.examsService.getWrongAnswers(user, query);
  }

  @Get('statistics')
  @Permissions('exams.read.self')
  getStatistics(@CurrentUser() user: AuthenticatedUser) {
    return this.examsService.getStatistics(user);
  }
}
