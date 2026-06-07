import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CatalogService } from './catalog.service.js';
import {
  CatalogQuestionsQueryDto,
  GradeSubjectsQueryDto,
} from './dto/catalog-query.dto.js';

@ApiTags('Catalog')
@ApiBearerAuth()
@Permissions('catalog.read')
@Controller('catalog')
export class CatalogController {
  constructor(
    @Inject(CatalogService)
    private readonly catalogService: CatalogService,
  ) {}

  @Get('grades')
  @ApiOperation({ summary: 'List active educational grades.' })
  @ApiOkResponse({ description: 'Active grades ordered for display.' })
  getGrades() {
    return this.catalogService.getGrades();
  }

  @Get('grades/:gradeId/tracks')
  @ApiOperation({ summary: 'List active tracks for a grade.' })
  @ApiOkResponse({ description: 'Active tracks ordered for display.' })
  getTracks(@Param('gradeId') gradeId: string) {
    return this.catalogService.getTracks(gradeId);
  }

  @Get('grades/:gradeId/subjects')
  @ApiOperation({ summary: 'List active subjects for a grade.' })
  @ApiOkResponse({ description: 'Active subjects ordered for display.' })
  getSubjects(
    @Param('gradeId') gradeId: string,
    @Query() query: GradeSubjectsQueryDto,
  ) {
    return this.catalogService.getSubjects(gradeId, query.trackId);
  }

  @Get('subjects/:subjectId/units')
  @ApiOperation({ summary: 'List active units for a subject.' })
  @ApiOkResponse({ description: 'Active units ordered for display.' })
  getUnits(@Param('subjectId') subjectId: string) {
    return this.catalogService.getUnits(subjectId);
  }

  @Get('units/:unitId/lessons')
  @ApiOperation({ summary: 'List active lessons for a unit.' })
  @ApiOkResponse({ description: 'Active lessons ordered for display.' })
  getLessons(@Param('unitId') unitId: string) {
    return this.catalogService.getLessons(unitId);
  }

  @Get('subjects/:subjectId/statistics')
  @ApiOperation({ summary: 'Read safe question statistics for a subject.' })
  @ApiOkResponse({ description: 'Safe aggregate catalog statistics.' })
  getSubjectStatistics(@Param('subjectId') subjectId: string) {
    return this.catalogService.getSubjectStatistics(subjectId);
  }

  @Get('questions')
  @ApiOperation({
    summary: 'Read paginated catalog questions without answer metadata.',
    description:
      'Requires Bearer token. Options do not include correctness flags. readyOnly defaults to true.',
  })
  @ApiOkResponse({
    description: 'Paginated questions with safe options and classification.',
  })
  getQuestions(@Query() query: CatalogQuestionsQueryDto) {
    return this.catalogService.getQuestions(query);
  }
}
