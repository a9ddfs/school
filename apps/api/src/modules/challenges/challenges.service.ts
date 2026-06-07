import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ChallengeParticipantStatus,
  ChallengeQuestionStatus,
  ChallengeStatus,
  ChallengeType,
  ExamAnswerStatus,
  NotificationType,
  prisma,
} from '@question-bank/database';
import { NotificationsService } from '../notifications/notifications.service.js';
import { RedisService } from '../redis/redis.service.js';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import type {
  ChallengeAnswerDto,
  ChallengeHistoryQueryDto,
  CreateChallengeDto,
  InviteChallengeDto,
} from './dto/challenges.dto.js';

const CHALLENGE_TTL_SECONDS = 60 * 60;

@Injectable()
export class ChallengesService {
  constructor(
    @Inject(RedisService) private readonly redis: RedisService,
    @Inject(NotificationsService)
    private readonly notifications: NotificationsService,
  ) {}

  async create(user: AuthenticatedUser, dto: CreateChallengeDto) {
    const maxPlayers =
      dto.type === ChallengeType.GROUP_LIVE
        ? Math.min(dto.maxPlayers, 30)
        : Math.min(dto.maxPlayers, 2);
    const questionIds = await this.selectQuestionIds(dto);
    if (questionIds.length === 0) {
      throw new BadRequestException('No questions available for challenge');
    }
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_SECONDS * 1000);

    const challenge = await prisma.challenge.create({
      data: {
        type: dto.type,
        createdByUserId: user.id,
        gradeId: dto.gradeId,
        subjectId: dto.subjectId,
        title: dto.title,
        questionCount: questionIds.length,
        durationSeconds: dto.durationSeconds,
        maxPlayers,
        expiresAt,
        participants: {
          create: {
            userId: user.id,
            status: ChallengeParticipantStatus.JOINED,
          },
        },
        questions: {
          create: questionIds.map((questionId, index) => ({
            questionId,
            order: index + 1,
          })),
        },
      },
      select: challengeSelect,
    });
    await this.writeState(challenge.id);
    return safeChallenge(challenge);
  }

  async createFromQuestionIds(
    user: AuthenticatedUser,
    dto: CreateChallengeDto,
    questionIds: bigint[],
  ) {
    if (questionIds.length === 0) {
      throw new BadRequestException('No questions available for challenge');
    }
    const challenge = await prisma.challenge.create({
      data: {
        type: dto.type,
        createdByUserId: user.id,
        gradeId: dto.gradeId,
        subjectId: dto.subjectId,
        title: dto.title,
        questionCount: questionIds.length,
        durationSeconds: dto.durationSeconds,
        maxPlayers: dto.maxPlayers,
        inviteCode:
          dto.type === ChallengeType.FRIEND_ASYNC ? inviteCode() : null,
        inviteExpiresAt:
          dto.type === ChallengeType.FRIEND_ASYNC
            ? new Date(Date.now() + CHALLENGE_TTL_SECONDS * 1000)
            : null,
        expiresAt: new Date(Date.now() + CHALLENGE_TTL_SECONDS * 1000),
        participants: {
          create: {
            userId: user.id,
            status: ChallengeParticipantStatus.JOINED,
          },
        },
        questions: {
          create: questionIds.map((questionId, index) => ({
            questionId,
            order: index + 1,
          })),
        },
      },
      select: challengeSelect,
    });
    await this.writeState(challenge.id);
    return safeChallenge(challenge);
  }

  async get(user: AuthenticatedUser, challengeId: string) {
    const challenge = await this.findVisibleChallenge(user.id, challengeId);
    return safeChallenge(challenge);
  }

  async history(user: AuthenticatedUser, query: ChallengeHistoryQueryDto) {
    const page = normalizePage(query.page);
    const limit = normalizeLimit(query.limit);
    const where = { participants: { some: { userId: user.id } } };
    const [total, items] = await Promise.all([
      prisma.challenge.count({ where }),
      prisma.challenge.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: challengeSelect,
      }),
    ]);
    return { page, limit, total, items: items.map(safeChallenge) };
  }

  async invite(
    user: AuthenticatedUser,
    challengeId: string,
    dto: InviteChallengeDto,
  ) {
    if (dto.inviteeId === user.id) {
      throw new BadRequestException('You cannot challenge yourself');
    }
    const challenge = await this.findOwnedWaitingChallenge(
      user.id,
      challengeId,
    );
    await prisma.challengeInvite.upsert({
      where: {
        challengeId_inviteeId: { challengeId, inviteeId: dto.inviteeId },
      },
      update: { status: 'PENDING', respondedAt: null },
      create: {
        challengeId,
        inviterId: user.id,
        inviteeId: dto.inviteeId,
      },
    });
    await this.notifications.create({
      userId: dto.inviteeId,
      type: NotificationType.CHALLENGE_INVITE,
      title: 'Challenge invite',
      body: 'You have a new challenge invite.',
      metadata: {
        challengeId,
        inviterId: user.id,
      },
    });
    await this.writeState(challenge.id);
    return this.get(user, challengeId);
  }

  async cancel(user: AuthenticatedUser, challengeId: string) {
    await this.findOwnedWaitingChallenge(user.id, challengeId);
    await prisma.challenge.update({
      where: { id: challengeId },
      data: { status: ChallengeStatus.CANCELLED, finishedAt: new Date() },
    });
    await this.clearState(challengeId);
    return this.get(user, challengeId);
  }

  async join(user: AuthenticatedUser, challengeId: string) {
    const challenge = await prisma.challenge.findUnique({
      where: { id: challengeId },
      include: { participants: true },
    });
    if (!challenge) throw new NotFoundException('Challenge was not found');
    if (challenge.status !== ChallengeStatus.WAITING) {
      throw new BadRequestException('Challenge is not joinable');
    }
    if (challenge.participants.some((item) => item.userId === user.id)) {
      throw new BadRequestException('Participant already joined');
    }
    if (challenge.participants.length >= challenge.maxPlayers) {
      throw new BadRequestException('Challenge room is full');
    }
    await prisma.challengeParticipant.create({
      data: { challengeId, userId: user.id },
    });
    await this.writeState(challengeId);
    return this.get(user, challengeId);
  }

  async leave(user: AuthenticatedUser, challengeId: string) {
    const participant = await this.findParticipant(user.id, challengeId);
    await prisma.challengeParticipant.update({
      where: { id: participant.id },
      data: { status: ChallengeParticipantStatus.LEFT, leftAt: new Date() },
    });
    await this.writeState(challengeId);
    return this.get(user, challengeId);
  }

  async ready(user: AuthenticatedUser, challengeId: string) {
    const participant = await this.findParticipant(user.id, challengeId);
    await prisma.challengeParticipant.update({
      where: { id: participant.id },
      data: { status: ChallengeParticipantStatus.READY, readyAt: new Date() },
    });
    await this.writeState(challengeId);
    return this.get(user, challengeId);
  }

  async start(user: AuthenticatedUser, challengeId: string) {
    const challenge = await this.findOwnedWaitingChallenge(
      user.id,
      challengeId,
    );
    const now = new Date();
    const firstQuestion = challenge.questions[0];
    if (!firstQuestion) {
      throw new BadRequestException('Challenge has no questions');
    }
    await prisma.challenge.update({
      where: { id: challengeId },
      data: { status: ChallengeStatus.IN_PROGRESS, startedAt: now },
    });
    await prisma.challengeQuestion.update({
      where: { id: firstQuestion.id },
      data: {
        status: ChallengeQuestionStatus.ACTIVE,
        startedAt: now,
        expiresAt: new Date(now.getTime() + challenge.durationSeconds * 1000),
      },
    });
    await this.writeState(challengeId);
    return this.currentQuestion(user, challengeId);
  }

  async answer(
    user: AuthenticatedUser,
    challengeId: string,
    dto: ChallengeAnswerDto,
  ) {
    const participant = await this.findParticipant(user.id, challengeId);
    const challengeQuestion = await prisma.challengeQuestion.findUnique({
      where: { id: dto.challengeQuestionId },
      include: {
        question: { include: { question_options: true } },
        answers: { where: { userId: user.id } },
      },
    });
    if (!challengeQuestion || challengeQuestion.challengeId !== challengeId) {
      throw new BadRequestException('Question does not belong to challenge');
    }
    if (challengeQuestion.status !== ChallengeQuestionStatus.ACTIVE) {
      throw new BadRequestException('Question is not active');
    }
    if (
      challengeQuestion.expiresAt &&
      challengeQuestion.expiresAt < new Date()
    ) {
      throw new BadRequestException('Question time has expired');
    }
    if (challengeQuestion.answers.length > 0) {
      throw new BadRequestException('Question already answered');
    }
    const selectedOptionId = parseBigInt(dto.selectedOptionId);
    const selectedOption = challengeQuestion.question.question_options.find(
      (option) => option.id === selectedOptionId,
    );
    if (!selectedOption) {
      throw new BadRequestException(
        'Selected option does not belong to question',
      );
    }
    const correct = isCorrectOption(
      selectedOption,
      challengeQuestion.question.correct_option_number,
      challengeQuestion.question.correct_answer,
    );
    const score = correct ? 10 : 0;
    await prisma.challengeAnswer.create({
      data: {
        challengeId,
        challengeQuestionId: challengeQuestion.id,
        participantId: participant.id,
        userId: user.id,
        questionId: challengeQuestion.questionId,
        selectedOptionId,
        status: correct ? ExamAnswerStatus.CORRECT : ExamAnswerStatus.INCORRECT,
        score,
        responseTimeMs: dto.responseTimeMs,
      },
    });
    await prisma.challengeParticipant.update({
      where: { id: participant.id },
      data: { score: { increment: score } },
    });
    await this.writeState(challengeId);
    return { correct, score, challengeQuestionId: challengeQuestion.id };
  }

  async currentState(user: AuthenticatedUser, challengeId: string) {
    await this.findVisibleChallenge(user.id, challengeId);
    return (
      (await this.redis.getJson(roomStateKey(challengeId))) ??
      this.writeState(challengeId)
    );
  }

  async currentQuestion(user: AuthenticatedUser, challengeId: string) {
    await this.findVisibleChallenge(user.id, challengeId);
    const question = await prisma.challengeQuestion.findFirst({
      where: { challengeId, status: ChallengeQuestionStatus.ACTIVE },
      include: { question: { include: { question_options: true } } },
      orderBy: { order: 'asc' },
    });
    if (!question) {
      throw new BadRequestException('No active question');
    }
    return {
      challengeQuestionId: question.id,
      order: question.order,
      expiresAt: question.expiresAt,
      question: {
        id: question.question.id.toString(),
        text: question.question.question_text,
        type: question.question.question_type,
        options: question.question.question_options.map((option) => ({
          id: option.id.toString(),
          key: option.option_key,
          text: option.option_text,
        })),
      },
    };
  }

  private async writeState(challengeId: string) {
    const challenge = await prisma.challenge.findUnique({
      where: { id: challengeId },
      select: challengeSelect,
    });
    if (!challenge) {
      throw new NotFoundException('Challenge was not found');
    }
    const payload = safeChallenge(challenge);
    await this.redis.setJson(
      roomStateKey(challengeId),
      payload,
      CHALLENGE_TTL_SECONDS,
    );
    await this.redis.setJson(
      `room:${challengeId}:players`,
      payload.participants,
      CHALLENGE_TTL_SECONDS,
    );
    await this.redis.setJson(
      `room:${challengeId}:scores`,
      payload.participants.map((item) => ({
        userId: item.userId,
        score: item.score,
      })),
      CHALLENGE_TTL_SECONDS,
    );
    await this.redis.setJson(
      `room:${challengeId}:expiresAt`,
      payload.expiresAt,
      CHALLENGE_TTL_SECONDS,
    );
    return payload;
  }

  private async clearState(challengeId: string) {
    await this.redis.deleteKeys([
      roomStateKey(challengeId),
      `room:${challengeId}:players`,
      `room:${challengeId}:scores`,
      `room:${challengeId}:question`,
      `room:${challengeId}:expiresAt`,
    ]);
  }

  private async findVisibleChallenge(userId: string, challengeId: string) {
    const challenge = await prisma.challenge.findUnique({
      where: { id: challengeId },
      select: challengeSelect,
    });
    if (!challenge) throw new NotFoundException('Challenge was not found');
    if (
      challenge.createdByUserId !== userId &&
      !challenge.participants.some((item) => item.userId === userId)
    ) {
      throw new ForbiddenException('Forbidden');
    }
    return challenge;
  }

  private async findOwnedWaitingChallenge(userId: string, challengeId: string) {
    const challenge = await prisma.challenge.findUnique({
      where: { id: challengeId },
      include: { questions: { orderBy: { order: 'asc' } } },
    });
    if (!challenge) throw new NotFoundException('Challenge was not found');
    if (challenge.createdByUserId !== userId)
      throw new ForbiddenException('Forbidden');
    if (challenge.status !== ChallengeStatus.WAITING) {
      throw new BadRequestException('Challenge is not waiting');
    }
    return challenge;
  }

  private async findParticipant(userId: string, challengeId: string) {
    const participant = await prisma.challengeParticipant.findUnique({
      where: { challengeId_userId: { challengeId, userId } },
    });
    if (!participant) throw new ForbiddenException('Forbidden');
    return participant;
  }

  private async selectQuestionIds(dto: CreateChallengeDto) {
    const classifications = await prisma.questionClassification.findMany({
      where: {
        ...(dto.gradeId ? { gradeId: dto.gradeId } : {}),
        ...(dto.subjectId ? { subjectId: dto.subjectId } : {}),
        question: {
          review_required: false,
          question_options: { some: {} },
        },
      },
      select: { questionId: true },
      take: Math.max(dto.questionCount * 10, 50),
    });
    return shuffle(classifications.map((item) => item.questionId)).slice(
      0,
      dto.questionCount,
    );
  }
}

const challengeSelect = {
  id: true,
  type: true,
  status: true,
  createdByUserId: true,
  gradeId: true,
  subjectId: true,
  title: true,
  questionCount: true,
  durationSeconds: true,
  maxPlayers: true,
  startedAt: true,
  finishedAt: true,
  expiresAt: true,
  createdAt: true,
  participants: {
    orderBy: { joinedAt: 'asc' },
    select: {
      id: true,
      userId: true,
      status: true,
      score: true,
      joinedAt: true,
      readyAt: true,
      leftAt: true,
      user: { select: { username: true, displayName: true } },
    },
  },
  questions: {
    orderBy: { order: 'asc' },
    select: {
      id: true,
      order: true,
      status: true,
      startedAt: true,
      expiresAt: true,
    },
  },
} as const;

function safeChallenge(challenge: {
  id: string;
  type: ChallengeType;
  status: ChallengeStatus;
  createdByUserId: string;
  gradeId: string | null;
  subjectId: string | null;
  title: string | null;
  questionCount: number;
  durationSeconds: number;
  maxPlayers: number;
  startedAt: Date | null;
  finishedAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  participants: Array<{
    id: string;
    userId: string;
    status: ChallengeParticipantStatus;
    score: number;
    joinedAt: Date;
    readyAt: Date | null;
    leftAt: Date | null;
    user: { username: string; displayName: string };
  }>;
  questions: Array<{
    id: string;
    order: number;
    status: ChallengeQuestionStatus;
    startedAt: Date | null;
    expiresAt: Date | null;
  }>;
}) {
  return {
    id: challenge.id,
    type: challenge.type,
    status: challenge.status,
    createdByUserId: challenge.createdByUserId,
    gradeId: challenge.gradeId,
    subjectId: challenge.subjectId,
    title: challenge.title,
    questionCount: challenge.questionCount,
    durationSeconds: challenge.durationSeconds,
    maxPlayers: challenge.maxPlayers,
    startedAt: challenge.startedAt,
    finishedAt: challenge.finishedAt,
    expiresAt: challenge.expiresAt,
    createdAt: challenge.createdAt,
    participants: challenge.participants.map((item) => ({
      id: item.id,
      userId: item.userId,
      username: item.user.username,
      displayName: item.user.displayName,
      status: item.status,
      score: item.score,
      joinedAt: item.joinedAt,
      readyAt: item.readyAt,
      leftAt: item.leftAt,
    })),
    questions: challenge.questions,
  };
}

function roomStateKey(challengeId: string) {
  return `room:${challengeId}:state`;
}

function normalizePage(page: number | undefined) {
  const value = Number(page ?? 1);
  return Number.isInteger(value) && value > 0 ? value : 1;
}

function normalizeLimit(limit: number | undefined) {
  const value = Number(limit ?? 20);
  return Number.isInteger(value) && value > 0 ? Math.min(value, 100) : 20;
}

function parseBigInt(value: string) {
  if (!/^\d+$/.test(value)) {
    throw new BadRequestException('Invalid numeric id');
  }
  return BigInt(value);
}

function isCorrectOption(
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

function shuffle<T>(items: T[]) {
  return [...items]
    .map((value) => ({ value, sort: Math.random() }))
    .sort((left, right) => left.sort - right.sort)
    .map((item) => item.value);
}

function inviteCode() {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}
