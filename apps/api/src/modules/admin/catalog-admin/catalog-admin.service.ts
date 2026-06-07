import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ClassificationSource,
  ClassificationStatus,
  Prisma,
  prisma,
} from '@question-bank/database';
import type { AuthenticatedUser } from '../../auth/types/auth.types.js';
import { parsePagination, writeAdminAudit } from '../admin-common.js';
import type {
  AdminClassificationsQueryDto,
  CatalogItemDto,
  CreateLessonDto,
  CreateSubjectDto,
  CreateTrackDto,
  CreateUnitDto,
  UpdateCatalogItemDto,
  UpdateClassificationDto,
} from './dto/catalog-admin.dto.js';

type CatalogEntityType = 'grade' | 'track' | 'subject' | 'unit' | 'lesson';

@Injectable()
export class CatalogAdminService {
  createGrade(user: AuthenticatedUser, dto: CatalogItemDto) {
    return this.createCatalogEntity(user, dto, 'grade');
  }

  updateGrade(user: AuthenticatedUser, id: string, dto: UpdateCatalogItemDto) {
    return this.updateCatalogEntity(user, id, dto, 'grade');
  }

  createTrack(user: AuthenticatedUser, dto: CreateTrackDto) {
    return this.createCatalogEntity(user, dto, 'track');
  }

  updateTrack(user: AuthenticatedUser, id: string, dto: UpdateCatalogItemDto) {
    return this.updateCatalogEntity(user, id, dto, 'track');
  }

  createSubject(user: AuthenticatedUser, dto: CreateSubjectDto) {
    return this.createCatalogEntity(user, dto, 'subject');
  }

  updateSubject(
    user: AuthenticatedUser,
    id: string,
    dto: UpdateCatalogItemDto,
  ) {
    return this.updateCatalogEntity(user, id, dto, 'subject');
  }

  createUnit(user: AuthenticatedUser, dto: CreateUnitDto) {
    return this.createCatalogEntity(user, dto, 'unit');
  }

  updateUnit(user: AuthenticatedUser, id: string, dto: UpdateCatalogItemDto) {
    return this.updateCatalogEntity(user, id, dto, 'unit');
  }

  createLesson(user: AuthenticatedUser, dto: CreateLessonDto) {
    return this.createCatalogEntity(user, dto, 'lesson');
  }

  updateLesson(user: AuthenticatedUser, id: string, dto: UpdateCatalogItemDto) {
    return this.updateCatalogEntity(user, id, dto, 'lesson');
  }

  async listClassifications(query: AdminClassificationsQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const where: Prisma.QuestionClassificationWhereInput = {
      ...(query.gradeId ? { gradeId: query.gradeId } : {}),
      ...(query.subjectId ? { subjectId: query.subjectId } : {}),
      ...(query.status ? { status: query.status } : {}),
    };
    const [total, items] = await Promise.all([
      prisma.questionClassification.count({ where }),
      prisma.questionClassification.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          questionId: true,
          gradeId: true,
          trackId: true,
          subjectId: true,
          unitId: true,
          lessonId: true,
          status: true,
          source: true,
          confidence: true,
          notes: true,
          isPrimary: true,
          reviewedAt: true,
          question: {
            select: {
              question_text: true,
              question_type: true,
              review_required: true,
            },
          },
        },
      }),
    ]);
    return {
      page,
      limit,
      total,
      items: items.map((item) => ({
        ...item,
        questionId: item.questionId.toString(),
        question: {
          text: item.question.question_text,
          type: item.question.question_type,
          reviewRequired: item.question.review_required,
        },
      })),
    };
  }

  async updateClassification(
    user: AuthenticatedUser,
    id: string,
    dto: UpdateClassificationDto,
  ) {
    const existing = await prisma.questionClassification.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Classification was not found');
    }
    await this.validateClassificationScope(dto);
    const updated = await prisma.questionClassification.update({
      where: { id },
      data: {
        ...dto,
        source: dto.source ?? ClassificationSource.MANUAL,
        status: dto.status ?? ClassificationStatus.CLASSIFIED,
        reviewedByUserId: user.id,
        reviewedAt: new Date(),
      },
      select: {
        id: true,
        questionId: true,
        gradeId: true,
        trackId: true,
        subjectId: true,
        unitId: true,
        lessonId: true,
        status: true,
        source: true,
        notes: true,
        reviewedAt: true,
      },
    });
    await writeAdminAudit({
      actorUserId: user.id,
      action: 'classification.updated',
      entityType: 'question_classification',
      entityId: id,
      metadata: { ...dto },
    });
    return { ...updated, questionId: updated.questionId.toString() };
  }

  private async createCatalogEntity(
    user: AuthenticatedUser,
    dto:
      | CatalogItemDto
      | CreateTrackDto
      | CreateSubjectDto
      | CreateUnitDto
      | CreateLessonDto,
    entityType: CatalogEntityType,
  ) {
    const created = await createEntity(entityType, dto);
    await writeAdminAudit({
      actorUserId: user.id,
      action: `${entityType}.created`,
      entityType,
      entityId: created.id,
      metadata: { ...dto },
    });
    return created;
  }

  private async updateCatalogEntity(
    user: AuthenticatedUser,
    id: string,
    dto: UpdateCatalogItemDto,
    entityType: CatalogEntityType,
  ) {
    const existing = await findEntity(entityType, id);
    if (!existing) {
      throw new NotFoundException(`${entityType} was not found`);
    }
    const updated = await updateEntity(entityType, id, dto);
    await writeAdminAudit({
      actorUserId: user.id,
      action: `${entityType}.updated`,
      entityType,
      entityId: id,
      metadata: { ...dto },
    });
    return updated;
  }

  private async validateClassificationScope(dto: UpdateClassificationDto) {
    if (dto.subjectId && dto.gradeId) {
      const subject = await prisma.educationalSubject.findFirst({
        where: {
          id: dto.subjectId,
          gradeId: dto.gradeId,
          ...(dto.trackId ? { trackId: dto.trackId } : {}),
        },
        select: { id: true },
      });
      if (!subject) {
        throw new BadRequestException('Invalid classification subject scope');
      }
    }
    if (dto.unitId && dto.subjectId) {
      const unit = await prisma.educationalUnit.findFirst({
        where: { id: dto.unitId, subjectId: dto.subjectId },
        select: { id: true },
      });
      if (!unit) throw new BadRequestException('Invalid unit scope');
    }
    if (dto.lessonId && dto.unitId) {
      const lesson = await prisma.educationalLesson.findFirst({
        where: { id: dto.lessonId, unitId: dto.unitId },
        select: { id: true },
      });
      if (!lesson) throw new BadRequestException('Invalid lesson scope');
    }
  }
}

const catalogSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  order: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

function createEntity(
  entityType: CatalogEntityType,
  dto:
    | CatalogItemDto
    | CreateTrackDto
    | CreateSubjectDto
    | CreateUnitDto
    | CreateLessonDto,
) {
  switch (entityType) {
    case 'grade':
      return prisma.educationalGrade.create({
        data: dto,
        select: catalogSelect,
      });
    case 'track':
      return prisma.educationalTrack.create({
        data: dto as CreateTrackDto,
        select: catalogSelect,
      });
    case 'subject':
      return prisma.educationalSubject.create({
        data: dto as CreateSubjectDto,
        select: catalogSelect,
      });
    case 'unit':
      return prisma.educationalUnit.create({
        data: dto as CreateUnitDto,
        select: catalogSelect,
      });
    case 'lesson':
      return prisma.educationalLesson.create({
        data: dto as CreateLessonDto,
        select: catalogSelect,
      });
  }
}

function findEntity(entityType: CatalogEntityType, id: string) {
  switch (entityType) {
    case 'grade':
      return prisma.educationalGrade.findUnique({
        where: { id },
        select: { id: true },
      });
    case 'track':
      return prisma.educationalTrack.findUnique({
        where: { id },
        select: { id: true },
      });
    case 'subject':
      return prisma.educationalSubject.findUnique({
        where: { id },
        select: { id: true },
      });
    case 'unit':
      return prisma.educationalUnit.findUnique({
        where: { id },
        select: { id: true },
      });
    case 'lesson':
      return prisma.educationalLesson.findUnique({
        where: { id },
        select: { id: true },
      });
  }
}

function updateEntity(
  entityType: CatalogEntityType,
  id: string,
  dto: UpdateCatalogItemDto,
) {
  switch (entityType) {
    case 'grade':
      return prisma.educationalGrade.update({
        where: { id },
        data: dto,
        select: catalogSelect,
      });
    case 'track':
      return prisma.educationalTrack.update({
        where: { id },
        data: dto,
        select: catalogSelect,
      });
    case 'subject':
      return prisma.educationalSubject.update({
        where: { id },
        data: dto,
        select: catalogSelect,
      });
    case 'unit':
      return prisma.educationalUnit.update({
        where: { id },
        data: dto,
        select: catalogSelect,
      });
    case 'lesson':
      return prisma.educationalLesson.update({
        where: { id },
        data: dto,
        select: catalogSelect,
      });
  }
}
