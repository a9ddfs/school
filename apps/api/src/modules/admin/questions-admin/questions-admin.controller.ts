import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../../common/decorators/permissions.decorator.js';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../../auth/types/auth.types.js';
import {
  AdminQuestionsQueryDto,
  UpdateQuestionStatusDto,
} from './dto/questions-admin.dto.js';
import { QuestionsAdminService } from './questions-admin.service.js';

@ApiTags('Admin Questions')
@ApiBearerAuth()
@Controller('admin/questions')
export class QuestionsAdminController {
  constructor(
    @Inject(QuestionsAdminService)
    private readonly questionsAdminService: QuestionsAdminService,
  ) {}

  @Get()
  @Permissions('content.questions.review')
  list(@Query() query: AdminQuestionsQueryDto) {
    return this.questionsAdminService.list(query);
  }

  @Get(':id')
  @Permissions('content.questions.review')
  get(@Param('id') id: string) {
    return this.questionsAdminService.get(id);
  }

  @Patch(':id/status')
  @Permissions('content.questions.update')
  updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateQuestionStatusDto,
  ) {
    return this.questionsAdminService.updateStatus(user, id, dto);
  }
}
