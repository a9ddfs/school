import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CatalogStatus,
  ClassificationStatus,
  prisma,
} from '@question-bank/database';
import type { CatalogQuestionsQueryDto } from './dto/catalog-query.dto.js';
import type {
  CatalogListItem,
  PaginatedCatalogQuestions,
} from './interfaces/catalog.interfaces.js';

const cuidPattern = /^c[a-z0-9]{20,}$/i;

@Injectable()
export class CatalogService {
  async getGrades(): Promise<CatalogListItem[]> {
    return prisma.educationalGrade.findMany({
      where: { status: CatalogStatus.ACTIVE },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      select: listItemSelect,
    });
  }

  async getTracks(gradeId: string): Promise<CatalogListItem[]> {
    this.assertCuid(gradeId);
    return prisma.educationalTrack.findMany({
      where: { gradeId, status: CatalogStatus.ACTIVE },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      select: listItemSelect,
    });
  }

  async getSubjects(
    gradeId: string,
    trackId?: string,
  ): Promise<CatalogListItem[]> {
    this.assertCuid(gradeId);
    if (trackId) {
      this.assertCuid(trackId);
    }

    return prisma.educationalSubject.findMany({
      where: {
        gradeId,
        ...(trackId ? { trackId } : {}),
        status: CatalogStatus.ACTIVE,
      },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      select: listItemSelect,
    });
  }

  async getUnits(subjectId: string): Promise<CatalogListItem[]> {
    this.assertCuid(subjectId);
    return prisma.educationalUnit.findMany({
      where: { subjectId, status: CatalogStatus.ACTIVE },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      select: listItemSelect,
    });
  }

  async getLessons(unitId: string): Promise<CatalogListItem[]> {
    this.assertCuid(unitId);
    return prisma.educationalLesson.findMany({
      where: { unitId, status: CatalogStatus.ACTIVE },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      select: listItemSelect,
    });
  }

  async getSubjectStatistics(subjectId: string) {
    this.assertCuid(subjectId);
    const [totalQuestions, statusCounts, unitsCount, lessonsCount] =
      await Promise.all([
        prisma.questionClassification.count({ where: { subjectId } }),
        prisma.questionClassification.groupBy({
          by: ['status'],
          where: { subjectId },
          _count: { _all: true },
        }),
        prisma.educationalUnit.count({ where: { subjectId } }),
        prisma.educationalLesson.count({
          where: { unit: { subjectId } },
        }),
      ]);
    const byStatus = Object.fromEntries(
      statusCounts.map((status) => [status.status, status._count._all]),
    );

    return {
      totalQuestions,
      partiallyClassified:
        byStatus[ClassificationStatus.PARTIALLY_CLASSIFIED] ?? 0,
      classified: byStatus[ClassificationStatus.CLASSIFIED] ?? 0,
      needsReview: byStatus[ClassificationStatus.NEEDS_REVIEW] ?? 0,
      unitsCount,
      lessonsCount,
    };
  }

  async getQuestions(
    query: CatalogQuestionsQueryDto,
  ): Promise<PaginatedCatalogQuestions> {
    const pagination = this.normalizePagination(query.page, query.limit);
    await this.validateQuestionFilters(query);
    const skip = (pagination.page - 1) * pagination.limit;
    const where = {
      gradeId: query.gradeId,
      ...(query.trackId ? { trackId: query.trackId } : {}),
      subjectId: query.subjectId,
      ...(query.unitId ? { unitId: query.unitId } : {}),
      ...(query.lessonId ? { lessonId: query.lessonId } : {}),
      ...(query.status ? { status: query.status } : {}),
      question: {
        ...(query.readyOnly ? { review_required: false } : {}),
        ...(query.type ? { question_type: query.type } : {}),
      },
    };

    const [total, classifications] = await Promise.all([
      prisma.questionClassification.count({ where }),
      prisma.questionClassification.findMany({
        where,
        orderBy: [{ questionId: 'asc' }],
        skip,
        take: pagination.limit,
        select: {
          status: true,
          gradeId: true,
          trackId: true,
          subjectId: true,
          unitId: true,
          lessonId: true,
          question: {
            select: {
              id: true,
              subject_id: true,
              question_text: true,
              question_type: true,
              model_number: true,
              model_code: true,
              source_reference: true,
              question_options: {
                orderBy: { sort_order: 'asc' },
                select: {
                  option_key: true,
                  option_text: true,
                  sort_order: true,
                },
              },
            },
          },
        },
      }),
    ]);

    return {
      page: pagination.page,
      limit: pagination.limit,
      total,
      items: classifications.map((classification) => ({
        id: classification.question.id.toString(),
        text: classification.question.question_text,
        type: classification.question.question_type,
        options: classification.question.question_options.map((option) => ({
          key: option.option_key,
          text: option.option_text,
          order: option.sort_order,
        })),
        classification: {
          status: classification.status,
          gradeId: classification.gradeId,
          trackId: classification.trackId,
          subjectId: classification.subjectId,
          unitId: classification.unitId,
          lessonId: classification.lessonId,
        },
        source: {
          legacySubjectId: classification.question.subject_id.toString(),
          modelNumber: classification.question.model_number,
          modelCode: classification.question.model_code,
          sourceReference: classification.question.source_reference,
        },
      })),
    };
  }

  private async validateQuestionFilters(query: CatalogQuestionsQueryDto) {
    const subject = await prisma.educationalSubject.findFirst({
      where: {
        id: query.subjectId,
        gradeId: query.gradeId,
        ...(query.trackId ? { trackId: query.trackId } : {}),
      },
      select: { id: true },
    });

    if (!subject) {
      throw new NotFoundException('Catalog subject was not found');
    }

    if (query.unitId) {
      const unit = await prisma.educationalUnit.findFirst({
        where: { id: query.unitId, subjectId: query.subjectId },
        select: { id: true },
      });

      if (!unit) {
        throw new BadRequestException('Unit does not belong to subject');
      }
    }

    if (query.lessonId) {
      if (!query.unitId) {
        throw new BadRequestException('lessonId requires unitId');
      }

      const lesson = await prisma.educationalLesson.findFirst({
        where: { id: query.lessonId, unitId: query.unitId },
        select: { id: true },
      });

      if (!lesson) {
        throw new BadRequestException('Lesson does not belong to unit');
      }
    }
  }

  private assertCuid(value: string) {
    if (!cuidPattern.test(value)) {
      throw new BadRequestException('Invalid catalog identifier');
    }
  }

  private normalizePagination(pageValue: number, limitValue: number) {
    const page = Number(pageValue ?? 1);
    const limit = Number(limitValue ?? 20);

    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      throw new BadRequestException('Invalid pagination query');
    }

    return { page, limit };
  }
}

const listItemSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  order: true,
} as const;
