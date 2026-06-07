import { Injectable, OnApplicationShutdown } from '@nestjs/common';
import { Prisma, prisma } from '@question-bank/database';

export interface DatabaseStatistics {
  questions: number;
  subjects: number;
  questionOptions: number;
  readyQuestions: number;
  manualReviewQuestions: number;
}

@Injectable()
export class DatabaseService implements OnApplicationShutdown {
  readonly client = prisma;
  private isClosed = false;

  async ping(): Promise<'up' | 'down'> {
    try {
      await this.client.$queryRaw`SELECT 1`;
      return 'up';
    } catch {
      return 'down';
    }
  }

  async getStatistics(): Promise<DatabaseStatistics> {
    const [questions, subjects, questionOptions, readyRows, manualRows] =
      await Promise.all([
        this.client.questions.count(),
        this.client.subjects.count(),
        this.client.question_options.count(),
        this.client.$queryRaw<Array<{ count: bigint }>>(
          Prisma.sql`SELECT COUNT(*)::bigint AS count FROM ready_questions`,
        ),
        this.client.$queryRaw<Array<{ count: bigint }>>(
          Prisma.sql`SELECT COUNT(*)::bigint AS count FROM manual_review_questions`,
        ),
      ]);

    return {
      questions,
      subjects,
      questionOptions,
      readyQuestions: Number(readyRows[0]?.count ?? 0n),
      manualReviewQuestions: Number(manualRows[0]?.count ?? 0n),
    };
  }

  async onApplicationShutdown() {
    if (this.isClosed) {
      return;
    }

    this.isClosed = true;
    await this.client.$disconnect();
  }
}
