import { Controller, Get, Inject, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import { ExamsService } from '../exams/exams.service.js';
import { MinisterialModelsQueryDto } from './dto/ministerial-models.dto.js';
import { MinisterialModelsService } from './ministerial-models.service.js';

@ApiTags('Ministerial Models')
@ApiBearerAuth()
@Controller('ministerial-models')
export class MinisterialModelsController {
  constructor(
    @Inject(MinisterialModelsService)
    private readonly ministerialModelsService: MinisterialModelsService,
    @Inject(ExamsService)
    private readonly examsService: ExamsService,
  ) {}

  @Get()
  @Permissions('ministerial_models.read')
  list(@Query() query: MinisterialModelsQueryDto) {
    return this.ministerialModelsService.listPublished(query);
  }

  @Get(':modelId')
  @Permissions('ministerial_models.read')
  get(@Param('modelId') modelId: string) {
    return this.ministerialModelsService.getPublished(modelId);
  }

  @Post(':modelId/attempts')
  @Permissions('ministerial_models.take')
  createAttempt(
    @CurrentUser() user: AuthenticatedUser,
    @Param('modelId') modelId: string,
  ) {
    return this.examsService.createMinisterialModelAttempt(user, modelId);
  }
}
