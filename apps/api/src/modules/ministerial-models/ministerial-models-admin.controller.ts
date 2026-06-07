import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import {
  AddMinisterialModelQuestionDto,
  CreateMinisterialModelDto,
  MinisterialModelsQueryDto,
  UpdateMinisterialModelDto,
  UpdateMinisterialModelStatusDto,
} from './dto/ministerial-models.dto.js';
import { MinisterialModelsService } from './ministerial-models.service.js';

@ApiTags('Admin Ministerial Models')
@ApiBearerAuth()
@Controller('admin/ministerial-models')
export class MinisterialModelsAdminController {
  constructor(
    @Inject(MinisterialModelsService)
    private readonly ministerialModelsService: MinisterialModelsService,
  ) {}

  @Get()
  @Permissions('ministerial_models.manage')
  list(@Query() query: MinisterialModelsQueryDto) {
    return this.ministerialModelsService.listAdmin(query);
  }

  @Get(':modelId')
  @Permissions('ministerial_models.manage')
  get(@Param('modelId') modelId: string) {
    return this.ministerialModelsService.getAdmin(modelId);
  }

  @Post()
  @Permissions('ministerial_models.manage')
  create(@Body() dto: CreateMinisterialModelDto) {
    return this.ministerialModelsService.create(dto);
  }

  @Patch(':modelId')
  @Permissions('ministerial_models.manage')
  update(
    @Param('modelId') modelId: string,
    @Body() dto: UpdateMinisterialModelDto,
  ) {
    return this.ministerialModelsService.update(modelId, dto);
  }

  @Patch(':modelId/status')
  @Permissions('ministerial_models.manage')
  updateStatus(
    @Param('modelId') modelId: string,
    @Body() dto: UpdateMinisterialModelStatusDto,
  ) {
    return this.ministerialModelsService.updateStatus(modelId, dto);
  }

  @Post(':modelId/questions')
  @Permissions('ministerial_models.manage')
  addQuestion(
    @Param('modelId') modelId: string,
    @Body() dto: AddMinisterialModelQuestionDto,
  ) {
    return this.ministerialModelsService.addQuestion(modelId, dto);
  }

  @Delete(':modelId/questions/:questionId')
  @Permissions('ministerial_models.manage')
  removeQuestion(
    @Param('modelId') modelId: string,
    @Param('questionId') questionId: string,
  ) {
    return this.ministerialModelsService.removeQuestion(modelId, questionId);
  }
}
