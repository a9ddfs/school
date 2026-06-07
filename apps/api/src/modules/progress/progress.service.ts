import { Injectable } from '@nestjs/common';
import { ProgressMasteryLevel, prisma } from '@question-bank/database';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';

@Injectable()
export class ProgressService {
  async recordFinishedAttempt(userId: string, attemptId: string) {
    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: { answers: true },
    });
    if (!attempt || attempt.userId !== userId || !attempt.subjectId) {
      return;
    }

    const answered = attempt.answers.length;
    const correct = attempt.answers.filter(
      (answer) => answer.status === 'CORRECT',
    ).length;
    const incorrect = attempt.answers.filter(
      (answer) => answer.status === 'INCORRECT',
    ).length;
    const now = new Date();
    const today = dateOnly(now);

    await prisma.studentSubjectProgress.upsert({
      where: {
        userId_subjectId: {
          userId,
          subjectId: attempt.subjectId,
        },
      },
      update: {
        answeredQuestions: { increment: answered },
        correctAnswers: { increment: correct },
        incorrectAnswers: { increment: incorrect },
        lastActivityAt: now,
      },
      create: {
        userId,
        subjectId: attempt.subjectId,
        answeredQuestions: answered,
        correctAnswers: correct,
        incorrectAnswers: incorrect,
        scorePercentage: 0,
        masteryLevel: ProgressMasteryLevel.NEW,
        lastActivityAt: now,
      },
    });
    await this.refreshSubjectProgress(userId, attempt.subjectId);

    await prisma.studentDailyActivity.upsert({
      where: { userId_activityDate: { userId, activityDate: today } },
      update: {
        answeredQuestions: { increment: answered },
        correctAnswers: { increment: correct },
        completedAttempts: { increment: 1 },
      },
      create: {
        userId,
        activityDate: today,
        answeredQuestions: answered,
        correctAnswers: correct,
        completedAttempts: 1,
      },
    });
    await this.updateStreak(userId, today);
  }

  async overview(user: AuthenticatedUser) {
    const [subjects, daily, streak] = await Promise.all([
      prisma.studentSubjectProgress.findMany({ where: { userId: user.id } }),
      prisma.studentDailyActivity.findMany({
        where: { userId: user.id },
        orderBy: { activityDate: 'desc' },
        take: 7,
      }),
      prisma.studentStreak.findUnique({ where: { userId: user.id } }),
    ]);
    return {
      subjectsCount: subjects.length,
      answeredQuestions: subjects.reduce(
        (sum, item) => sum + item.answeredQuestions,
        0,
      ),
      correctAnswers: subjects.reduce(
        (sum, item) => sum + item.correctAnswers,
        0,
      ),
      recentDailyActivity: daily,
      streak: streak ?? {
        currentDays: 0,
        longestDays: 0,
        lastActivityDate: null,
      },
    };
  }

  async subjects(user: AuthenticatedUser) {
    return prisma.studentSubjectProgress.findMany({
      where: { userId: user.id },
      orderBy: { lastActivityAt: 'desc' },
      include: { subject: { select: { id: true, name: true, slug: true } } },
    });
  }

  async daily(user: AuthenticatedUser) {
    return prisma.studentDailyActivity.findMany({
      where: { userId: user.id },
      orderBy: { activityDate: 'desc' },
      take: 30,
    });
  }

  async streak(user: AuthenticatedUser) {
    return (
      (await prisma.studentStreak.findUnique({
        where: { userId: user.id },
      })) ?? {
        currentDays: 0,
        longestDays: 0,
        lastActivityDate: null,
      }
    );
  }

  private async refreshSubjectProgress(userId: string, subjectId: string) {
    const progress = await prisma.studentSubjectProgress.findUniqueOrThrow({
      where: { userId_subjectId: { userId, subjectId } },
    });
    const scorePercentage =
      progress.answeredQuestions === 0
        ? 0
        : Math.round(
            (progress.correctAnswers / progress.answeredQuestions) * 10000,
          ) / 100;
    const masteryLevel =
      scorePercentage >= 90
        ? ProgressMasteryLevel.MASTERED
        : scorePercentage >= 70
          ? ProgressMasteryLevel.PRACTICING
          : progress.answeredQuestions > 0
            ? ProgressMasteryLevel.LEARNING
            : ProgressMasteryLevel.NEW;
    await prisma.studentSubjectProgress.update({
      where: { id: progress.id },
      data: { scorePercentage, masteryLevel },
    });
  }

  private async updateStreak(userId: string, today: Date) {
    const existing = await prisma.studentStreak.findUnique({
      where: { userId },
    });
    if (!existing?.lastActivityDate) {
      await prisma.studentStreak.upsert({
        where: { userId },
        update: { currentDays: 1, longestDays: 1, lastActivityDate: today },
        create: {
          userId,
          currentDays: 1,
          longestDays: 1,
          lastActivityDate: today,
        },
      });
      return;
    }
    const last = dateOnly(existing.lastActivityDate);
    const diffDays = Math.round((today.getTime() - last.getTime()) / 86400000);
    const currentDays =
      diffDays === 0
        ? existing.currentDays
        : diffDays === 1
          ? existing.currentDays + 1
          : 1;
    await prisma.studentStreak.update({
      where: { userId },
      data: {
        currentDays,
        longestDays: Math.max(existing.longestDays, currentDays),
        lastActivityDate: today,
      },
    });
  }
}

function dateOnly(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}
