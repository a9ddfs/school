import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../../common/decorators/permissions.decorator.js';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../../auth/types/auth.types.js';
import { CatalogAdminService } from './catalog-admin.service.js';
import {
  AdminClassificationsQueryDto,
  CatalogItemDto,
  CreateLessonDto,
  CreateSubjectDto,
  CreateTrackDto,
  CreateUnitDto,
  UpdateCatalogItemDto,
  UpdateClassificationDto,
} from './dto/catalog-admin.dto.js';

@ApiTags('Admin Catalog')
@ApiBearerAuth()
@Controller('admin/catalog')
export class CatalogAdminController {
  constructor(
    @Inject(CatalogAdminService)
    private readonly catalogAdminService: CatalogAdminService,
  ) {}

  @Post('grades')
  @Permissions('catalog.manage')
  createGrade(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CatalogItemDto,
  ) {
    return this.catalogAdminService.createGrade(user, dto);
  }

  @Patch('grades/:id')
  @Permissions('catalog.manage')
  updateGrade(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateCatalogItemDto,
  ) {
    return this.catalogAdminService.updateGrade(user, id, dto);
  }

  @Post('tracks')
  @Permissions('catalog.manage')
  createTrack(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateTrackDto,
  ) {
    return this.catalogAdminService.createTrack(user, dto);
  }

  @Patch('tracks/:id')
  @Permissions('catalog.manage')
  updateTrack(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateCatalogItemDto,
  ) {
    return this.catalogAdminService.updateTrack(user, id, dto);
  }

  @Post('subjects')
  @Permissions('catalog.manage')
  createSubject(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSubjectDto,
  ) {
    return this.catalogAdminService.createSubject(user, dto);
  }

  @Patch('subjects/:id')
  @Permissions('catalog.manage')
  updateSubject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateCatalogItemDto,
  ) {
    return this.catalogAdminService.updateSubject(user, id, dto);
  }

  @Post('units')
  @Permissions('catalog.manage')
  createUnit(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateUnitDto,
  ) {
    return this.catalogAdminService.createUnit(user, dto);
  }

  @Patch('units/:id')
  @Permissions('catalog.manage')
  updateUnit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateCatalogItemDto,
  ) {
    return this.catalogAdminService.updateUnit(user, id, dto);
  }

  @Post('lessons')
  @Permissions('catalog.manage')
  createLesson(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateLessonDto,
  ) {
    return this.catalogAdminService.createLesson(user, dto);
  }

  @Patch('lessons/:id')
  @Permissions('catalog.manage')
  updateLesson(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateCatalogItemDto,
  ) {
    return this.catalogAdminService.updateLesson(user, id, dto);
  }

  @Get('classifications')
  @Permissions('catalog.classifications.review')
  listClassifications(@Query() query: AdminClassificationsQueryDto) {
    return this.catalogAdminService.listClassifications(query);
  }

  @Patch('classifications/:id')
  @Permissions('catalog.classifications.review')
  updateClassification(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateClassificationDto,
  ) {
    return this.catalogAdminService.updateClassification(user, id, dto);
  }
}
