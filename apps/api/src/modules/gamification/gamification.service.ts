import { Inject, Injectable } from '@nestjs/common';
import {
  AchievementType,
  ExamAnswerStatus,
  ExamAttemptMode,
  LeaderboardPeriod,
  NotificationType,
  PointsTransactionType,
  Prisma,
  WrongAnswerStatus,
  prisma,
} from '@question-bank/database';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { RedisService } from '../redis/redis.service.js';
import type { LeaderboardQueryDto } from './dto/leaderboard-query.dto.js';

const LEADERBOARD_CACHE_SECONDS = 60;
const MAX_POINTS_PER_EVENT = 500;

const achievementDefinitions = [
  {
    code: 'first-exam',
    type: AchievementType.FIRST_EXAM,
    title: 'First exam',
    description: 'Finished the first exam or training attempt.',
    points: 25,
  },
  {
    code: 'first-challenge',
    type: AchievementType.FIRST_CHALLENGE,
    title: 'First challenge',
    description: 'Joined the first challenge.',
    points: 25,
  },
  {
    code: 'five-day-streak',
    type: AchievementType.FIVE_DAY_STREAK,
    title: '5-day streak',
    description: 'Practiced for five consecutive days.',
    points: 50,
  },
  {
    code: 'ten-exams',
    type: AchievementType.TEN_EXAMS,
    title: '10 exams',
    description: 'Finished ten exam or training attempts.',
    points: 75,
  },
  {
    code: 'master-ten-wrong-questions',
    type: AchievementType.MASTER_TEN_WRONG_QUESTIONS,
    title: 'Master 10 wrong questions',
    description: 'Mastered ten previously wrong questions.',
    points: 100,
  },
  {
    code: 'five-wins',
    type: AchievementType.FIVE_WINS,
    title: '5 wins',
    description: 'Won five challenges.',
    points: 100,
  },
  {
    code: 'hundred-correct-answers',
    type: AchievementType.HUNDRED_CORRECT_ANSWERS,
    title: '100 correct answers',
    description: 'Answered one hundred questions correctly.',
    points: 100,
  },
] as const;

interface AwardPointsInput {
  userId: string;
  type: PointsTransactionType;
  sourceType: string;
  sourceId: string;
  idempotencyKey: string;
  points: number;
  metadata?: Prisma.InputJsonObject;
}

export interface LeaderboardItem {
  rank: number;
  userId: string;
  username: string;
  displayName: string;
  points: number;
}

@Injectable()
export class GamificationService {
  constructor(
    @Inject(RedisService) private readonly redis: RedisService,
    @Inject(NotificationsService)
    private readonly notifications: NotificationsService,
  ) {}

  async getMe(user: AuthenticatedUser) {
    await this.ensureAchievements();
    const [balance, transactions, userAchievements] = await Promise.all([
      this.ensureBalance(user.id),
      prisma.pointsTransaction.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          type: true,
          points: true,
          sourceType: true,
          sourceId: true,
          createdAt: true,
        },
      }),
      prisma.userAchievement.findMany({
        where: { userId: user.id },
        include: { achievement: true },
        orderBy: { unlockedAt: 'desc' },
      }),
    ]);

    return {
      balance,
      recentTransactions: transactions,
      achievements: userAchievements.map((item) => ({
        code: item.achievement.code,
        type: item.achievement.type,
        title: item.achievement.title,
        points: item.achievement.points,
        unlockedAt: item.unlockedAt,
      })),
    };
  }

  async getAchievements(user: AuthenticatedUser) {
    await this.ensureAchievements();
    const [achievements, unlocked] = await Promise.all([
      prisma.achievement.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.userAchievement.findMany({
        where: { userId: user.id },
        select: { achievementId: true, unlockedAt: true },
      }),
    ]);
    const unlockedById = new Map(
      unlocked.map((item) => [item.achievementId, item.unlockedAt]),
    );

    return achievements.map((achievement) => ({
      code: achievement.code,
      type: achievement.type,
      title: achievement.title,
      description: achievement.description,
      points: achievement.points,
      unlocked: unlockedById.has(achievement.id),
      unlockedAt: unlockedById.get(achievement.id) ?? null,
    }));
  }

  async getLeaderboard(user: AuthenticatedUser, query: LeaderboardQueryDto) {
    const period = query.period ?? LeaderboardPeriod.ALL_TIME;
    const limit = Math.min(query.limit ?? 100, 100);
    const periodKey = periodKeyFor(period);
    const cacheKey = [
      'leaderboard',
      period,
      periodKey,
      query.gradeId ?? 'all',
      query.subjectId ?? 'all',
      limit.toString(),
    ].join(':');
    const cached = await this.redis.getJson<LeaderboardItem[]>(cacheKey);
    const items =
      cached ?? (await this.calculateLeaderboard(period, query, limit));
    if (!cached) {
      await this.redis.setJson(cacheKey, items, LEADERBOARD_CACHE_SECONDS);
    }

    return {
      period,
      periodKey,
      gradeId: query.gradeId ?? null,
      subjectId: query.subjectId ?? null,
      limit,
      items,
      currentStudent: await this.calculateStudentRank(user.id, period, query),
    };
  }

  async awardExamFinished(userId: string, attemptId: string) {
    const attempt = await prisma.examAttempt.findUniqueOrThrow({
      where: { id: attemptId },
      select: {
        id: true,
        mode: true,
        gradeId: true,
        subjectId: true,
        questionCount: true,
        correctCount: true,
        scorePercentage: true,
      },
    });
    const basePoints = attempt.mode === ExamAttemptMode.TRAINING ? 5 : 10;
    const accuracyPoints = Math.round(attempt.scorePercentage / 5);
    const completionPoints = Math.min(
      MAX_POINTS_PER_EVENT,
      basePoints + attempt.correctCount * 2 + accuracyPoints,
    );

    await this.awardPoints({
      userId,
      type:
        attempt.mode === ExamAttemptMode.TRAINING
          ? PointsTransactionType.TRAINING_FINISHED
          : PointsTransactionType.EXAM_FINISHED,
      sourceType: 'exam_attempt',
      sourceId: attempt.id,
      idempotencyKey: `exam:${attempt.id}`,
      points: completionPoints,
      metadata: {
        mode: attempt.mode,
        gradeId: attempt.gradeId,
        subjectId: attempt.subjectId,
        questionCount: attempt.questionCount,
        correctCount: attempt.correctCount,
      },
    });
    await this.evaluateAchievements(userId);
  }

  private async awardPoints(input: AwardPointsInput) {
    const points = Math.max(0, Math.min(input.points, MAX_POINTS_PER_EVENT));
    if (points === 0) return null;

    try {
      return await prisma.$transaction(async (tx) => {
        const existingBalance = await tx.studentPointsBalance.findUnique({
          where: { userId: input.userId },
          select: { totalPoints: true },
        });
        const nextTotalPoints = (existingBalance?.totalPoints ?? 0) + points;
        const transaction = await tx.pointsTransaction.create({
          data: {
            userId: input.userId,
            type: input.type,
            points,
            sourceType: input.sourceType,
            sourceId: input.sourceId,
            idempotencyKey: input.idempotencyKey,
            metadata: input.metadata ?? {},
          },
        });
        await tx.studentPointsBalance.upsert({
          where: { userId: input.userId },
          update: {
            totalPoints: { increment: points },
            level: levelForPoints(nextTotalPoints),
          },
          create: {
            userId: input.userId,
            totalPoints: points,
            level: levelForPoints(points),
          },
        });
        return transaction;
      });
    } catch (error) {
      if (isUniqueConstraint(error)) {
        return prisma.pointsTransaction.findUnique({
          where: { idempotencyKey: input.idempotencyKey },
        });
      }
      throw error;
    }
  }

  private async evaluateAchievements(userId: string) {
    await this.ensureAchievements();
    const [finishedAttempts, correctAnswers, masteredWrongAnswers] =
      await Promise.all([
        prisma.examAttempt.count({
          where: { userId, status: 'FINISHED' },
        }),
        prisma.studentAnswer.count({
          where: { userId, status: ExamAnswerStatus.CORRECT },
        }),
        prisma.studentWrongAnswer.count({
          where: { userId, status: WrongAnswerStatus.MASTERED },
        }),
      ]);

    if (finishedAttempts >= 1) {
      await this.unlockAchievement(userId, AchievementType.FIRST_EXAM);
    }
    if (finishedAttempts >= 10) {
      await this.unlockAchievement(userId, AchievementType.TEN_EXAMS);
    }
    if (correctAnswers >= 100) {
      await this.unlockAchievement(
        userId,
        AchievementType.HUNDRED_CORRECT_ANSWERS,
      );
    }
    if (masteredWrongAnswers >= 10) {
      await this.unlockAchievement(
        userId,
        AchievementType.MASTER_TEN_WRONG_QUESTIONS,
      );
    }
  }

  private async unlockAchievement(userId: string, type: AchievementType) {
    const achievement = await prisma.achievement.findFirst({
      where: { type, isActive: true },
    });
    if (!achievement) return;

    try {
      await prisma.userAchievement.create({
        data: { userId, achievementId: achievement.id },
      });
    } catch (error) {
      if (isUniqueConstraint(error)) return;
      throw error;
    }

    if (achievement.points > 0) {
      await this.awardPoints({
        userId,
        type: PointsTransactionType.ACHIEVEMENT_UNLOCKED,
        sourceType: 'achievement',
        sourceId: achievement.id,
        idempotencyKey: `achievement:${userId}:${achievement.code}`,
        points: achievement.points,
        metadata: { achievementType: achievement.type },
      });
    }
    await this.notifications.create({
      userId,
      type: NotificationType.ACHIEVEMENT_UNLOCKED,
      title: 'Achievement unlocked',
      body: achievement.title,
      metadata: {
        achievementCode: achievement.code,
        achievementType: achievement.type,
      },
    });
  }

  private async calculateLeaderboard(
    period: LeaderboardPeriod,
    query: LeaderboardQueryDto,
    limit: number,
  ): Promise<LeaderboardItem[]> {
    const rows = await this.rankedRows(period, query);
    const topRows = rows.slice(0, limit);
    const users = await prisma.user.findMany({
      where: { id: { in: topRows.map((row) => row.userId) } },
      select: { id: true, username: true, displayName: true },
    });
    const usersById = new Map(users.map((item) => [item.id, item]));

    return topRows.map((row) => {
      const account = usersById.get(row.userId);
      return {
        rank: row.rank,
        userId: row.userId,
        username: account?.username ?? 'student',
        displayName: account?.displayName ?? 'Student',
        points: row.points,
      };
    });
  }

  private async calculateStudentRank(
    userId: string,
    period: LeaderboardPeriod,
    query: LeaderboardQueryDto,
  ) {
    const row = (await this.rankedRows(period, query)).find(
      (item) => item.userId === userId,
    );
    return row ?? null;
  }

  private async rankedRows(
    period: LeaderboardPeriod,
    query: LeaderboardQueryDto,
  ) {
    const grouped = await prisma.pointsTransaction.groupBy({
      by: ['userId'],
      where: transactionWhere(period, query),
      _sum: { points: true },
    });
    return grouped
      .map((item) => ({
        userId: item.userId,
        points: item._sum.points ?? 0,
      }))
      .sort((left, right) =>
        right.points === left.points
          ? left.userId.localeCompare(right.userId)
          : right.points - left.points,
      )
      .map((item, index) => ({ ...item, rank: index + 1 }));
  }

  private async ensureBalance(userId: string) {
    return prisma.studentPointsBalance.upsert({
      where: { userId },
      update: {},
      create: { userId },
      select: {
        totalPoints: true,
        level: true,
        updatedAt: true,
      },
    });
  }

  private async ensureAchievements() {
    await Promise.all(
      achievementDefinitions.map((achievement) =>
        prisma.achievement.upsert({
          where: { code: achievement.code },
          update: {
            type: achievement.type,
            title: achievement.title,
            description: achievement.description,
            points: achievement.points,
            isActive: true,
          },
          create: achievement,
        }),
      ),
    );
  }
}

function transactionWhere(
  period: LeaderboardPeriod,
  query: LeaderboardQueryDto,
): Prisma.PointsTransactionWhereInput {
  const since = sinceFor(period);
  return {
    ...(since ? { createdAt: { gte: since } } : {}),
    ...(query.gradeId
      ? { user: { studentProfile: { gradeId: query.gradeId } } }
      : {}),
    ...(query.subjectId
      ? { metadata: { path: ['subjectId'], equals: query.subjectId } }
      : {}),
  };
}

function sinceFor(period: LeaderboardPeriod) {
  const now = new Date();
  if (period === LeaderboardPeriod.DAILY) {
    return new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
  }
  if (period === LeaderboardPeriod.WEEKLY) {
    const day = now.getUTCDay();
    const diff = day === 0 ? 6 : day - 1;
    return new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - diff,
      ),
    );
  }
  if (period === LeaderboardPeriod.MONTHLY) {
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  }
  return null;
}

function periodKeyFor(period: LeaderboardPeriod) {
  const since = sinceFor(period);
  if (!since) return 'all';
  return since.toISOString().slice(0, 10);
}

function levelForPoints(points: number) {
  return Math.floor(points / 500) + 1;
}

function isUniqueConstraint(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}
