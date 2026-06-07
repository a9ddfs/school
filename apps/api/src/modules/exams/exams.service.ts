import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ExamAnswerStatus,
  ExamAttemptMode,
  ExamAttemptStatus,
  ExamScopeType,
  MinisterialModelStatus,
  Prisma,
  WrongAnswerStatus,
  prisma,
} from '@question-bank/database';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import type {
  CreateExamAttemptDto,
  ExamHistoryQueryDto,
  SubmitStudentAnswerDto,
} from './dto/exam-attempt.dto.js';
import { ProgressService } from '../progress/progress.service.js';
import { GamificationService } from '../gamification/gamification.service.js';

const MAX_QUESTION_COUNT = 50;

@Injectable()
export class ExamsService {
  constructor(
    @Inject(ProgressService)
    private readonly progressService: ProgressService,
    @Inject(GamificationService)
    private readonly gamificationService: GamificationService,
  ) {}

  async createAttempt(user: AuthenticatedUser, dto: CreateExamAttemptDto) {
    const questionCount = Math.min(dto.questionCount, MAX_QUESTION_COUNT);
    const questionIds = await this.selectQuestionIds(
      user.id,
      dto,
      questionCount,
    );

    if (questionIds.length === 0) {
      throw new BadRequestException('No questions available for this scope');
    }

    const attempt = await prisma.examAttempt.create({
      data: {
        userId: user.id,
        mode: dto.mode,
        scopeType: dto.scopeType,
        gradeId: dto.gradeId,
        trackId: dto.trackId,
        subjectId: dto.subjectId,
        unitId: dto.unitId,
        lessonId: dto.lessonId,
        questionCount: questionIds.length,
        durationSeconds: dto.durationSeconds,
        questions: {
          create: await Promise.all(
            questionIds.map(async (questionId, index) => ({
              questionId,
              order: index + 1,
              optionOrder: await this.shuffledOptionIds(questionId),
            })),
          ),
        },
        auditLogs: {
          create: {
            userId: user.id,
            event: 'exam_attempt.created',
            metadata: {
              mode: dto.mode,
              scopeType: dto.scopeType,
              questionCount: questionIds.length,
            },
          },
        },
      },
    });

    return this.getAttempt(user, attempt.id);
  }

  async createMinisterialModelAttempt(
    user: AuthenticatedUser,
    modelId: string,
  ) {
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

    const attempt = await prisma.examAttempt.create({
      data: {
        userId: user.id,
        mode: ExamAttemptMode.EXAM,
        scopeType: ExamScopeType.SUBJECT,
        gradeId: model.gradeId,
        trackId: model.trackId,
        subjectId: model.subjectId,
        ministerialModelId: model.id,
        questionCount: model.questions.length,
        durationSeconds: model.durationSeconds,
        questions: {
          create: await Promise.all(
            model.questions.map(async (question, index) => ({
              questionId: question.questionId,
              order: index + 1,
              optionOrder: await this.shuffledOptionIds(question.questionId),
            })),
          ),
        },
        auditLogs: {
          create: {
            userId: user.id,
            event: 'ministerial_model_attempt.created',
            metadata: {
              ministerialModelId: model.id,
              questionCount: model.questions.length,
            },
          },
        },
      },
    });

    return this.getAttempt(user, attempt.id);
  }

  async getAttempt(user: AuthenticatedUser, attemptId: string) {
    const attempt = await this.findOwnedAttempt(user.id, attemptId);
    const questions = await this.safeAttemptQuestions(attemptId);

    return {
      id: attempt.id,
      mode: attempt.mode,
      scopeType: attempt.scopeType,
      ministerialModelId: attempt.ministerialModelId,
      status: attempt.status,
      questionCount: attempt.questionCount,
      answeredCount: attempt.answeredCount,
      startedAt: attempt.startedAt,
      finishedAt: attempt.finishedAt,
      questions,
    };
  }

  async submitAnswer(
    user: AuthenticatedUser,
    attemptId: string,
    dto: SubmitStudentAnswerDto,
  ) {
    const attempt = await this.findOwnedAttempt(user.id, attemptId);
    if (attempt.status !== ExamAttemptStatus.IN_PROGRESS) {
      throw new BadRequestException('Attempt is not in progress');
    }

    const attemptQuestion = attempt.questions.find(
      (question) => question.id === dto.attemptQuestionId,
    );
    if (!attemptQuestion) {
      throw new BadRequestException('Question does not belong to this attempt');
    }
    if (attemptQuestion.studentAnswer) {
      throw new BadRequestException('Question already answered');
    }

    if (!dto.selectedOptionId) {
      throw new BadRequestException('selectedOptionId is required');
    }
    const selectedOptionId = BigInt(dto.selectedOptionId);
    const selectedOption = attemptQuestion.question.question_options.find(
      (option) => option.id === selectedOptionId,
    );
    if (!selectedOption) {
      throw new BadRequestException(
        'Selected option does not belong to question',
      );
    }

    const isCorrect = this.isCorrectOption(
      selectedOption,
      attemptQuestion.question.correct_option_number,
      attemptQuestion.question.correct_answer,
    );
    const status = isCorrect
      ? ExamAnswerStatus.CORRECT
      : ExamAnswerStatus.INCORRECT;

    await prisma.studentAnswer.create({
      data: {
        attemptId: attempt.id,
        attemptQuestionId: attemptQuestion.id,
        userId: user.id,
        questionId: attemptQuestion.questionId,
        selectedOptionId,
        status,
        responseTimeMs: dto.responseTimeMs,
      },
    });
    await this.updateWrongAnswer(
      user.id,
      attemptQuestion.questionId,
      isCorrect,
    );
    await this.recalculateAttempt(attempt.id);
    await this.audit(attempt.id, user.id, 'exam_answer.submitted', {
      attemptQuestionId: attemptQuestion.id,
      status,
    });

    return {
      attemptQuestionId: attemptQuestion.id,
      status,
      ...(attempt.mode === ExamAttemptMode.TRAINING
        ? {
            correct: isCorrect,
            correctOptionId:
              this.correctOptionId(attemptQuestion.question)?.toString() ??
              null,
          }
        : {}),
    };
  }

  async finishAttempt(user: AuthenticatedUser, attemptId: string) {
    const attempt = await this.findOwnedAttempt(user.id, attemptId);
    if (attempt.status === ExamAttemptStatus.FINISHED) {
      return this.getResult(user, attemptId);
    }

    await this.recalculateAttempt(attempt.id);
    await prisma.examAttempt.update({
      where: { id: attempt.id },
      data: {
        status: ExamAttemptStatus.FINISHED,
        finishedAt: new Date(),
      },
    });
    await this.progressService.recordFinishedAttempt(user.id, attempt.id);
    await this.gamificationService.awardExamFinished(user.id, attempt.id);
    await this.audit(attempt.id, user.id, 'exam_attempt.finished', {});
    return this.getResult(user, attemptId);
  }

  async getResult(user: AuthenticatedUser, attemptId: string) {
    const attempt = await this.findOwnedAttempt(user.id, attemptId);
    if (attempt.status !== ExamAttemptStatus.FINISHED) {
      throw new BadRequestException('Attempt is not finished');
    }

    const questions = await this.resultQuestions(attempt.id);
    return {
      id: attempt.id,
      mode: attempt.mode,
      ministerialModelId: attempt.ministerialModelId,
      status: attempt.status,
      questionCount: attempt.questionCount,
      answeredCount: attempt.answeredCount,
      correctCount: attempt.correctCount,
      incorrectCount: attempt.incorrectCount,
      scorePercentage: attempt.scorePercentage,
      startedAt: attempt.startedAt,
      finishedAt: attempt.finishedAt,
      questions,
    };
  }

  async getHistory(user: AuthenticatedUser, query: ExamHistoryQueryDto) {
    const { page, limit } = this.normalizePagination(query.page, query.limit);
    const [total, attempts] = await Promise.all([
      prisma.examAttempt.count({ where: { userId: user.id } }),
      prisma.examAttempt.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          mode: true,
          scopeType: true,
          ministerialModelId: true,
          status: true,
          questionCount: true,
          correctCount: true,
          scorePercentage: true,
          createdAt: true,
          finishedAt: true,
        },
      }),
    ]);
    return { page, limit, total, items: attempts };
  }

  async getWrongAnswers(user: AuthenticatedUser, query: ExamHistoryQueryDto) {
    const { page, limit } = this.normalizePagination(query.page, query.limit);
    const [total, items] = await Promise.all([
      prisma.studentWrongAnswer.count({ where: { userId: user.id } }),
      prisma.studentWrongAnswer.findMany({
        where: { userId: user.id },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          status: true,
          wrongCount: true,
          correctStreak: true,
          lastAnsweredAt: true,
          question: {
            select: {
              id: true,
              question_text: true,
              question_type: true,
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
        id: item.id,
        status: item.status,
        wrongCount: item.wrongCount,
        correctStreak: item.correctStreak,
        lastAnsweredAt: item.lastAnsweredAt,
        question: {
          id: item.question.id.toString(),
          text: item.question.question_text,
          type: item.question.question_type,
        },
      })),
    };
  }

  async getStatistics(user: AuthenticatedUser) {
    const [attempts, finished, answers, wrongActive] = await Promise.all([
      prisma.examAttempt.count({ where: { userId: user.id } }),
      prisma.examAttempt.count({
        where: { userId: user.id, status: ExamAttemptStatus.FINISHED },
      }),
      prisma.studentAnswer.groupBy({
        by: ['status'],
        where: { userId: user.id },
        _count: { _all: true },
      }),
      prisma.studentWrongAnswer.count({
        where: { userId: user.id, status: WrongAnswerStatus.ACTIVE },
      }),
    ]);
    const byStatus = Object.fromEntries(
      answers.map((answer) => [answer.status, answer._count._all]),
    );
    return {
      attempts,
      finishedAttempts: finished,
      correctAnswers: byStatus[ExamAnswerStatus.CORRECT] ?? 0,
      incorrectAnswers: byStatus[ExamAnswerStatus.INCORRECT] ?? 0,
      activeWrongAnswers: wrongActive,
    };
  }

  private async selectQuestionIds(
    userId: string,
    dto: CreateExamAttemptDto,
    questionCount: number,
  ) {
    if (dto.scopeType === ExamScopeType.WRONG_ANSWERS) {
      const wrongAnswers = await prisma.studentWrongAnswer.findMany({
        where: { userId, status: WrongAnswerStatus.ACTIVE },
        select: { questionId: true },
        take: questionCount * 3,
      });
      return shuffle(wrongAnswers.map((item) => item.questionId)).slice(
        0,
        questionCount,
      );
    }

    const classifications = await prisma.questionClassification.findMany({
      where: {
        ...(dto.gradeId ? { gradeId: dto.gradeId } : {}),
        ...(dto.trackId ? { trackId: dto.trackId } : {}),
        ...(dto.subjectId ? { subjectId: dto.subjectId } : {}),
        ...(dto.unitId ? { unitId: dto.unitId } : {}),
        ...(dto.lessonId ? { lessonId: dto.lessonId } : {}),
        question: {
          review_required: false,
          question_options: { some: {} },
        },
      },
      select: { questionId: true },
      take: Math.max(questionCount * 10, 100),
    });

    return shuffle(classifications.map((item) => item.questionId)).slice(
      0,
      questionCount,
    );
  }

  private async shuffledOptionIds(questionId: bigint) {
    const options = await prisma.question_options.findMany({
      where: { question_id: questionId },
      orderBy: { sort_order: 'asc' },
      select: { id: true },
    });
    return shuffle(options.map((option) => option.id.toString()));
  }

  private async findOwnedAttempt(userId: string, attemptId: string) {
    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        questions: {
          orderBy: { order: 'asc' },
          include: {
            studentAnswer: true,
            question: {
              include: {
                question_options: { orderBy: { sort_order: 'asc' } },
              },
            },
          },
        },
      },
    });
    if (!attempt) {
      throw new NotFoundException('Attempt was not found');
    }
    if (attempt.userId !== userId) {
      throw new ForbiddenException('Forbidden');
    }
    return attempt;
  }

  private async safeAttemptQuestions(attemptId: string) {
    const rows = await prisma.examAttemptQuestion.findMany({
      where: { attemptId },
      orderBy: { order: 'asc' },
      include: {
        studentAnswer: true,
        question: { include: { question_options: true } },
      },
    });

    return rows.map((row) => ({
      attemptQuestionId: row.id,
      order: row.order,
      answered: Boolean(row.studentAnswer),
      question: {
        id: row.question.id.toString(),
        text: row.question.question_text,
        type: row.question.question_type,
        options: this.orderedOptions(row),
      },
    }));
  }

  private async resultQuestions(attemptId: string) {
    const rows = await prisma.examAttemptQuestion.findMany({
      where: { attemptId },
      orderBy: { order: 'asc' },
      include: {
        studentAnswer: true,
        question: { include: { question_options: true } },
      },
    });

    return rows.map((row) => ({
      attemptQuestionId: row.id,
      order: row.order,
      answerStatus: row.studentAnswer?.status ?? ExamAnswerStatus.SKIPPED,
      selectedOptionId: row.studentAnswer?.selectedOptionId?.toString() ?? null,
      correctOptionId: this.correctOptionId(row.question)?.toString() ?? null,
    }));
  }

  private orderedOptions(row: {
    optionOrder: Prisma.JsonValue;
    question: {
      question_options: Array<{
        id: bigint;
        option_key: string;
        option_text: string;
      }>;
    };
  }) {
    const order = Array.isArray(row.optionOrder)
      ? row.optionOrder.flatMap((item) => {
          if (typeof item === 'string') {
            return [item];
          }
          if (typeof item === 'number') {
            return [item.toString()];
          }
          return [];
        })
      : [];
    const byId = new Map(
      row.question.question_options.map((option) => [
        option.id.toString(),
        option,
      ]),
    );
    const ordered = order
      .map((id) => byId.get(id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
    const fallback = row.question.question_options.filter(
      (option) => !order.includes(option.id.toString()),
    );

    return [...ordered, ...fallback].map((option) => ({
      id: option.id.toString(),
      key: option.option_key,
      text: option.option_text,
    }));
  }

  private isCorrectOption(
    option: { option_key: string; option_text: string; sort_order: number },
    correctOptionNumber: string | null,
    correctAnswer: string,
  ) {
    const normalizedCorrectOption = correctOptionNumber?.trim();
    return (
      option.option_key === normalizedCorrectOption ||
      option.sort_order.toString() === normalizedCorrectOption ||
      option.option_text.trim() === correctAnswer.trim()
    );
  }

  private correctOptionId(question: {
    correct_option_number: string | null;
    correct_answer: string;
    question_options: Array<{
      id: bigint;
      option_key: string;
      option_text: string;
      sort_order: number;
    }>;
  }) {
    return question.question_options.find((option) =>
      this.isCorrectOption(
        option,
        question.correct_option_number,
        question.correct_answer,
      ),
    )?.id;
  }

  private async recalculateAttempt(attemptId: string) {
    const answers = await prisma.studentAnswer.groupBy({
      by: ['status'],
      where: { attemptId },
      _count: { _all: true },
    });
    const byStatus = Object.fromEntries(
      answers.map((answer) => [answer.status, answer._count._all]),
    );
    const correctCount = byStatus[ExamAnswerStatus.CORRECT] ?? 0;
    const incorrectCount = byStatus[ExamAnswerStatus.INCORRECT] ?? 0;
    const answeredCount = correctCount + incorrectCount;
    const attempt = await prisma.examAttempt.findUniqueOrThrow({
      where: { id: attemptId },
      select: { questionCount: true },
    });
    const scorePercentage =
      attempt.questionCount === 0
        ? 0
        : Math.round((correctCount / attempt.questionCount) * 10000) / 100;

    await prisma.examAttempt.update({
      where: { id: attemptId },
      data: { answeredCount, correctCount, incorrectCount, scorePercentage },
    });
  }

  private async updateWrongAnswer(
    userId: string,
    questionId: bigint,
    correct: boolean,
  ) {
    const existing = await prisma.studentWrongAnswer.findUnique({
      where: { userId_questionId: { userId, questionId } },
    });
    if (correct) {
      if (!existing) return;
      const correctStreak = existing.correctStreak + 1;
      await prisma.studentWrongAnswer.update({
        where: { id: existing.id },
        data: {
          correctStreak,
          status:
            correctStreak >= 3 ? WrongAnswerStatus.MASTERED : existing.status,
          lastAnsweredAt: new Date(),
        },
      });
      return;
    }

    await prisma.studentWrongAnswer.upsert({
      where: { userId_questionId: { userId, questionId } },
      update: {
        status: WrongAnswerStatus.ACTIVE,
        wrongCount: { increment: 1 },
        correctStreak: 0,
        lastAnsweredAt: new Date(),
      },
      create: {
        userId,
        questionId,
        status: WrongAnswerStatus.ACTIVE,
        wrongCount: 1,
        correctStreak: 0,
        lastAnsweredAt: new Date(),
      },
    });
  }

  private async audit(
    attemptId: string,
    userId: string,
    event: string,
    metadata: Record<string, string | number | boolean>,
  ) {
    await prisma.examAttemptAuditLog.create({
      data: { attemptId, userId, event, metadata },
    });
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

function shuffle<T>(items: T[]) {
  return [...items]
    .map((value) => ({ value, sort: Math.random() }))
    .sort((left, right) => left.sort - right.sort)
    .map((item) => item.value);
}
