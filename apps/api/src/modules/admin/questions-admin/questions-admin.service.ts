import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, prisma } from '@question-bank/database';
import type { AuthenticatedUser } from '../../auth/types/auth.types.js';
import {
  parsePagination,
  parseQuestionId,
  writeAdminAudit,
} from '../admin-common.js';
import type {
  AdminQuestionsQueryDto,
  UpdateQuestionStatusDto,
} from './dto/questions-admin.dto.js';

@Injectable()
export class QuestionsAdminService {
  async list(query: AdminQuestionsQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const where = questionWhere(query);
    const [total, questions] = await Promise.all([
      prisma.questions.count({ where }),
      prisma.questions.findMany({
        where,
        orderBy: { id: 'asc' },
        skip,
        take: limit,
        select: questionListSelect,
      }),
    ]);
    return { page, limit, total, items: questions.map(safeQuestion) };
  }

  async get(questionIdValue: string) {
    const questionId = parseQuestionId(questionIdValue);
    const question = await prisma.questions.findUnique({
      where: { id: questionId },
      select: questionDetailSelect,
    });
    if (!question) {
      throw new NotFoundException('Question was not found');
    }
    return safeQuestion(question);
  }

  async updateStatus(
    user: AuthenticatedUser,
    questionIdValue: string,
    dto: UpdateQuestionStatusDto,
  ) {
    if (!dto.statusOverride && !dto.textOverride && !dto.explanationOverride) {
      throw new BadRequestException('At least one override field is required');
    }
    const questionId = parseQuestionId(questionIdValue);
    const question = await prisma.questions.findUnique({
      where: { id: questionId },
      select: { id: true },
    });
    if (!question) {
      throw new NotFoundException('Question was not found');
    }
    const override = await prisma.questionOverride.upsert({
      where: { questionId },
      update: {
        textOverride: dto.textOverride,
        explanationOverride: dto.explanationOverride,
        statusOverride: dto.statusOverride,
        reviewedByUserId: user.id,
      },
      create: {
        questionId,
        textOverride: dto.textOverride,
        explanationOverride: dto.explanationOverride,
        statusOverride: dto.statusOverride,
        createdByUserId: user.id,
        reviewedByUserId: user.id,
      },
      select: {
        id: true,
        questionId: true,
        textOverride: true,
        explanationOverride: true,
        statusOverride: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    await writeAdminAudit({
      actorUserId: user.id,
      action: 'question.override.updated',
      entityType: 'question_override',
      entityId: override.id,
      metadata: {
        questionId: questionId.toString(),
        changedFields: Object.keys(dto),
      },
    });
    return { ...override, questionId: override.questionId.toString() };
  }
}

const questionListSelect = {
  id: true,
  question_text: true,
  question_type: true,
  review_required: true,
  model_number: true,
  model_code: true,
  source_reference: true,
  overrides: {
    select: {
      id: true,
      textOverride: true,
      explanationOverride: true,
      statusOverride: true,
      updatedAt: true,
    },
  },
} satisfies Prisma.questionsSelect;

const questionDetailSelect = {
  ...questionListSelect,
  correct_answer: true,
  correct_option_number: true,
  explanation: true,
  question_options: {
    orderBy: { sort_order: 'asc' },
    select: {
      id: true,
      option_key: true,
      option_text: true,
      sort_order: true,
    },
  },
  classifications: {
    select: {
      id: true,
      gradeId: true,
      trackId: true,
      subjectId: true,
      unitId: true,
      lessonId: true,
      status: true,
      source: true,
    },
  },
} satisfies Prisma.questionsSelect;

function questionWhere(
  query: AdminQuestionsQueryDto,
): Prisma.questionsWhereInput {
  return {
    ...(query.type ? { question_type: query.type } : {}),
    ...(query.reviewRequired !== undefined
      ? { review_required: query.reviewRequired }
      : {}),
    ...(query.search
      ? { question_text: { contains: query.search, mode: 'insensitive' } }
      : {}),
  };
}

function safeQuestion(question: {
  id: bigint;
  question_text: string;
  question_type: string;
  review_required: boolean;
  model_number: string | null;
  model_code: string | null;
  source_reference: string | null;
  correct_answer?: string;
  correct_option_number?: string | null;
  explanation?: string | null;
  overrides: Array<{
    id: string;
    textOverride: string | null;
    explanationOverride: string | null;
    statusOverride: string | null;
    updatedAt: Date;
  }>;
  question_options?: Array<{
    id: bigint;
    option_key: string;
    option_text: string;
    sort_order: number;
  }>;
  classifications?: Array<{
    id: string;
    gradeId: string;
    trackId: string | null;
    subjectId: string;
    unitId: string | null;
    lessonId: string | null;
    status: string;
    source: string;
  }>;
}) {
  return {
    id: question.id.toString(),
    text: question.question_text,
    type: question.question_type,
    reviewRequired: question.review_required,
    modelNumber: question.model_number,
    modelCode: question.model_code,
    sourceReference: question.source_reference,
    correctAnswer: question.correct_answer,
    correctOptionNumber: question.correct_option_number,
    explanation: question.explanation,
    override: question.overrides[0] ?? null,
    options: question.question_options?.map((option) => ({
      id: option.id.toString(),
      key: option.option_key,
      text: option.option_text,
      order: option.sort_order,
    })),
    classifications: question.classifications,
  };
}
