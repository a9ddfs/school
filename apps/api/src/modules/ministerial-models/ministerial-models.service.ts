import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  MinisterialModelStatus,
  Prisma,
  prisma,
} from '@question-bank/database';
import type {
  AddMinisterialModelQuestionDto,
  CreateMinisterialModelDto,
  MinisterialModelsQueryDto,
  UpdateMinisterialModelDto,
  UpdateMinisterialModelStatusDto,
} from './dto/ministerial-models.dto.js';

@Injectable()
export class MinisterialModelsService {
  async listPublished(query: MinisterialModelsQueryDto) {
    const { page, limit } = normalizePagination(query.page, query.limit);
    const where = {
      status: MinisterialModelStatus.PUBLISHED,
      ...modelFilters(query),
    };
    const [total, items] = await Promise.all([
      prisma.ministerialModel.count({ where }),
      prisma.ministerialModel.findMany({
        where,
        orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: modelListSelect,
      }),
    ]);
    return { page, limit, total, items };
  }

  async listAdmin(query: MinisterialModelsQueryDto) {
    const { page, limit } = normalizePagination(query.page, query.limit);
    const where = modelFilters(query);
    const [total, items] = await Promise.all([
      prisma.ministerialModel.count({ where }),
      prisma.ministerialModel.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        select: modelListSelect,
      }),
    ]);
    return { page, limit, total, items };
  }

  async getPublished(modelId: string) {
    const model = await prisma.ministerialModel.findFirst({
      where: {
        id: modelId,
        status: MinisterialModelStatus.PUBLISHED,
      },
      select: modelDetailSelect,
    });
    if (!model) {
      throw new NotFoundException('Ministerial model was not found');
    }
    return safeModelDetail(model);
  }

  async getAdmin(modelId: string) {
    const model = await prisma.ministerialModel.findUnique({
      where: { id: modelId },
      select: modelDetailSelect,
    });
    if (!model) {
      throw new NotFoundException('Ministerial model was not found');
    }
    return safeModelDetail(model);
  }

  async create(dto: CreateMinisterialModelDto) {
    await this.ensureCatalogScope(dto.gradeId, dto.trackId, dto.subjectId);
    const model = await prisma.ministerialModel.create({
      data: {
        gradeId: dto.gradeId,
        trackId: dto.trackId,
        subjectId: dto.subjectId,
        title: dto.title,
        year: dto.year,
        round: dto.round,
        durationSeconds: dto.durationSeconds,
        description: dto.description,
      },
      select: modelDetailSelect,
    });
    return safeModelDetail(model);
  }

  async update(modelId: string, dto: UpdateMinisterialModelDto) {
    await this.ensureModel(modelId);
    const model = await prisma.ministerialModel.update({
      where: { id: modelId },
      data: dto,
      select: modelDetailSelect,
    });
    return safeModelDetail(model);
  }

  async updateStatus(modelId: string, dto: UpdateMinisterialModelStatusDto) {
    const model = await prisma.ministerialModel.findUnique({
      where: { id: modelId },
      select: { id: true, questions: { select: { id: true }, take: 1 } },
    });
    if (!model) {
      throw new NotFoundException('Ministerial model was not found');
    }
    if (
      dto.status === MinisterialModelStatus.PUBLISHED &&
      model.questions.length === 0
    ) {
      throw new BadRequestException('Published models require questions');
    }
    const updated = await prisma.ministerialModel.update({
      where: { id: modelId },
      data: { status: dto.status },
      select: modelDetailSelect,
    });
    return safeModelDetail(updated);
  }

  async addQuestion(modelId: string, dto: AddMinisterialModelQuestionDto) {
    const model = await this.ensureModel(modelId);
    const questionId = parseQuestionId(dto.questionId);
    await this.ensureQuestionBelongsToModelSubject(questionId, model.subjectId);

    await prisma.ministerialModelQuestion.create({
      data: {
        modelId,
        questionId,
        order: dto.order,
        score: dto.score,
      },
    });
    return this.getAdmin(modelId);
  }

  async removeQuestion(modelId: string, questionIdValue: string) {
    await this.ensureModel(modelId);
    const questionId = parseQuestionId(questionIdValue);
    const existing = await prisma.ministerialModelQuestion.findUnique({
      where: { modelId_questionId: { modelId, questionId } },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Ministerial model question was not found');
    }
    await prisma.ministerialModelQuestion.delete({
      where: { id: existing.id },
    });
    return this.getAdmin(modelId);
  }

  async questionIdsForAttempt(modelId: string) {
    const model = await prisma.ministerialModel.findFirst({
      where: {
        id: modelId,
        status: MinisterialModelStatus.PUBLISHED,
      },
      select: {
        id: true,
        gradeId: true,
        trackId: true,
        subjectId: true,
        durationSeconds: true,
        questions: {
          orderBy: { order: 'asc' },
          select: { questionId: true },
        },
      },
    });
    if (!model) {
      throw new NotFoundException('Ministerial model was not found');
    }
    if (model.questions.length === 0) {
      throw new BadRequestException('Ministerial model has no questions');
    }
    return {
      id: model.id,
      gradeId: model.gradeId,
      trackId: model.trackId,
      subjectId: model.subjectId,
      durationSeconds: model.durationSeconds,
      questionIds: model.questions.map((question) => question.questionId),
    };
  }

  private async ensureModel(modelId: string) {
    const model = await prisma.ministerialModel.findUnique({
      where: { id: modelId },
      select: { id: true, subjectId: true },
    });
    if (!model) {
      throw new NotFoundException('Ministerial model was not found');
    }
    return model;
  }

  private async ensureCatalogScope(
    gradeId: string,
    trackId: string | undefined,
    subjectId: string,
  ) {
    const subject = await prisma.educationalSubject.findFirst({
      where: {
        id: subjectId,
        gradeId,
        ...(trackId ? { trackId } : {}),
      },
      select: { id: true },
    });
    if (!subject) {
      throw new BadRequestException('Invalid ministerial model catalog scope');
    }
  }

  private async ensureQuestionBelongsToModelSubject(
    questionId: bigint,
    subjectId: string,
  ) {
    const classification = await prisma.questionClassification.findFirst({
      where: {
        questionId,
        subjectId,
        question: {
          review_required: false,
          question_options: { some: {} },
        },
      },
      select: { id: true },
    });
    if (!classification) {
      throw new BadRequestException(
        'Question is not available for this ministerial model subject',
      );
    }
  }
}

const modelListSelect = {
  id: true,
  title: true,
  year: true,
  round: true,
  durationSeconds: true,
  status: true,
  grade: { select: { id: true, name: true, slug: true } },
  track: { select: { id: true, name: true, slug: true } },
  subject: { select: { id: true, name: true, slug: true } },
  _count: { select: { questions: true, attempts: true } },
} satisfies Prisma.MinisterialModelSelect;

const modelDetailSelect = {
  ...modelListSelect,
  description: true,
  createdAt: true,
  updatedAt: true,
  questions: {
    orderBy: { order: 'asc' },
    select: {
      id: true,
      order: true,
      score: true,
      question: {
        select: {
          id: true,
          question_text: true,
          question_type: true,
        },
      },
    },
  },
} satisfies Prisma.MinisterialModelSelect;

function safeModelDetail(model: {
  questions?: Array<{
    id: string;
    order: number;
    score: number | null;
    question: { id: bigint; question_text: string; question_type: string };
  }>;
}) {
  return {
    ...model,
    questions: model.questions?.map((item) => ({
      id: item.id,
      order: item.order,
      score: item.score,
      question: {
        id: item.question.id.toString(),
        text: item.question.question_text,
        type: item.question.question_type,
      },
    })),
  };
}

function modelFilters(query: MinisterialModelsQueryDto) {
  return {
    ...(query.gradeId ? { gradeId: query.gradeId } : {}),
    ...(query.trackId ? { trackId: query.trackId } : {}),
    ...(query.subjectId ? { subjectId: query.subjectId } : {}),
    ...(query.year ? { year: query.year } : {}),
    ...(query.round ? { round: query.round } : {}),
  };
}

function normalizePagination(pageValue: number, limitValue: number) {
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

function parseQuestionId(questionId: string) {
  if (!/^\d+$/.test(questionId)) {
    throw new BadRequestException('Question id must be numeric');
  }
  return BigInt(questionId);
}
