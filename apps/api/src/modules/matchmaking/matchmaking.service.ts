import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ChallengeType, prisma } from '@question-bank/database';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import { ChallengesService } from '../challenges/challenges.service.js';
import { RedisService } from '../redis/redis.service.js';
import type {
  DailyChallengeAttemptDto,
  DailyChallengeConfigDto,
  DailyChallengeQueryDto,
  MatchmakingJoinDto,
} from './dto/matchmaking.dto.js';

const MATCHMAKING_TTL_SECONDS = 120;
const DAILY_CACHE_SECONDS = 60 * 60;

@Injectable()
export class MatchmakingService {
  constructor(
    @Inject(RedisService) private readonly redis: RedisService,
    @Inject(ChallengesService) private readonly challenges: ChallengesService,
  ) {}

  async join(user: AuthenticatedUser, dto: MatchmakingJoinDto) {
    const key = matchmakingKey(dto.gradeId, dto.subjectId);
    const waitingUserId = await this.redis.getString(key);
    if (waitingUserId && waitingUserId !== user.id) {
      await this.redis.deleteKeys([key]);
      const challenge = await this.challenges.create(user, {
        type: ChallengeType.RANDOM_MATCH,
        gradeId: dto.gradeId,
        subjectId: dto.subjectId,
        questionCount: 5,
        durationSeconds: 60,
        maxPlayers: 2,
        title: 'Random match',
      });
      await prisma.matchmakingHistory.createMany({
        data: [
          {
            userId: waitingUserId,
            matchedUserId: user.id,
            gradeId: dto.gradeId,
            subjectId: dto.subjectId,
            challengeId: challenge.id,
            status: 'MATCHED',
            matchedAt: new Date(),
          },
          {
            userId: user.id,
            matchedUserId: waitingUserId,
            gradeId: dto.gradeId,
            subjectId: dto.subjectId,
            challengeId: challenge.id,
            status: 'MATCHED',
            matchedAt: new Date(),
          },
        ],
      });
      return { matched: true, challenge };
    }

    await this.redis.setString(key, user.id, MATCHMAKING_TTL_SECONDS);
    await prisma.matchmakingHistory.create({
      data: {
        userId: user.id,
        gradeId: dto.gradeId,
        subjectId: dto.subjectId,
        status: 'WAITING',
      },
    });
    return { matched: false, key, ttlSeconds: MATCHMAKING_TTL_SECONDS };
  }

  async cancel(user: AuthenticatedUser, dto: MatchmakingJoinDto) {
    const key = matchmakingKey(dto.gradeId, dto.subjectId);
    const waitingUserId = await this.redis.getString(key);
    if (waitingUserId === user.id) {
      await this.redis.deleteKeys([key]);
    }
    await prisma.matchmakingHistory.updateMany({
      where: {
        userId: user.id,
        gradeId: dto.gradeId,
        subjectId: dto.subjectId,
        status: 'WAITING',
      },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });
    return { status: 'cancelled' };
  }

  async createAsyncChallenge(
    user: AuthenticatedUser,
    dto: DailyChallengeConfigDto,
  ) {
    const questionIds = await this.dailyQuestionIds(dto);
    return this.challenges.createFromQuestionIds(
      user,
      {
        type: ChallengeType.FRIEND_ASYNC,
        gradeId: dto.gradeId,
        subjectId: dto.subjectId,
        questionCount: questionIds.length,
        durationSeconds: 600,
        maxPlayers: 2,
        title: 'Async friend challenge',
      },
      questionIds,
    );
  }

  async getDaily(dto: DailyChallengeQueryDto) {
    const cacheKey = dailyCacheKey(dto);
    const cached = await this.redis.getJson(cacheKey);
    if (cached) return cached;
    const daily = await this.ensureDailyChallenge({
      ...dto,
      questionCount: 5,
    });
    const payload = safeDaily(daily);
    await this.redis.setJson(cacheKey, payload, DAILY_CACHE_SECONDS);
    return payload;
  }

  async startDailyAttempt(
    user: AuthenticatedUser,
    dto: DailyChallengeAttemptDto,
  ) {
    const daily = await this.ensureDailyChallenge({
      gradeId: dto.gradeId,
      subjectId: dto.subjectId,
      questionCount: 5,
    });
    if (dto.official) {
      const existing = await prisma.dailyChallengeAttempt.findUnique({
        where: {
          dailyChallengeId_userId_official: {
            dailyChallengeId: daily.id,
            userId: user.id,
            official: true,
          },
        },
      });
      if (existing) {
        throw new BadRequestException(
          'Official daily challenge already attempted',
        );
      }
    }
    const questionIds = daily.questions.map((item) => item.questionId);
    const challenge = await this.challenges.createFromQuestionIds(
      user,
      {
        type: ChallengeType.DAILY,
        gradeId: dto.gradeId,
        subjectId: dto.subjectId,
        questionCount: questionIds.length,
        durationSeconds: 600,
        maxPlayers: 1,
        title: daily.title,
      },
      questionIds,
    );
    await prisma.dailyChallengeAttempt.create({
      data: {
        dailyChallengeId: daily.id,
        userId: user.id,
        challengeId: challenge.id,
        official: dto.official,
      },
    });
    return { dailyChallengeId: daily.id, challenge };
  }

  private async ensureDailyChallenge(dto: DailyChallengeConfigDto) {
    const challengeDate = todayUtcDate();
    const existing = await prisma.dailyChallenge.findFirst({
      where: {
        challengeDate,
        gradeId: dto.gradeId ?? null,
        subjectId: dto.subjectId ?? null,
      },
      include: { questions: { orderBy: { order: 'asc' } } },
    });
    if (existing) return existing;

    const questionIds = await this.dailyQuestionIds(dto);
    if (questionIds.length === 0) {
      throw new BadRequestException(
        'No questions available for daily challenge',
      );
    }
    return prisma.dailyChallenge.create({
      data: {
        challengeDate,
        gradeId: dto.gradeId,
        subjectId: dto.subjectId,
        title: `Daily challenge ${challengeDate.toISOString().slice(0, 10)}`,
        questionCount: questionIds.length,
        questions: {
          create: questionIds.map((questionId, index) => ({
            questionId,
            order: index + 1,
          })),
        },
      },
      include: { questions: { orderBy: { order: 'asc' } } },
    });
  }

  private async dailyQuestionIds(dto: DailyChallengeConfigDto) {
    const classifications = await prisma.questionClassification.findMany({
      where: {
        ...(dto.gradeId ? { gradeId: dto.gradeId } : {}),
        ...(dto.subjectId ? { subjectId: dto.subjectId } : {}),
        question: { review_required: false, question_options: { some: {} } },
      },
      orderBy: { questionId: 'asc' },
      select: { questionId: true },
      take: dto.questionCount,
    });
    return classifications.map((item) => item.questionId);
  }
}

function matchmakingKey(gradeId: string, subjectId: string) {
  return `matchmaking:${gradeId}:${subjectId}`;
}

function dailyCacheKey(dto: DailyChallengeQueryDto) {
  return `daily:${todayUtcDate().toISOString().slice(0, 10)}:${dto.gradeId ?? 'all'}:${dto.subjectId ?? 'all'}`;
}

function todayUtcDate() {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

function safeDaily(daily: {
  id: string;
  challengeDate: Date;
  title: string;
  questionCount: number;
  questions: Array<{ id: string; order: number; questionId: bigint }>;
}) {
  return {
    id: daily.id,
    challengeDate: daily.challengeDate,
    title: daily.title,
    questionCount: daily.questionCount,
    questions: daily.questions.map((item) => ({
      id: item.id,
      order: item.order,
      questionId: item.questionId.toString(),
    })),
  };
}
