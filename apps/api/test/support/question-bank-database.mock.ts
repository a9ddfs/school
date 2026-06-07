import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { Pool } from 'pg';

loadEnv({ path: path.resolve(__dirname, '../../../../.env') });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required for database e2e tests.');
}

const pool = new Pool({ connectionString, allowExitOnIdle: true });
let poolClosed = false;

async function countFrom(
  tableName: 'questions' | 'subjects' | 'question_options',
) {
  const result = await pool.query<{ count: string }>(
    `SELECT COUNT(*) AS count FROM ${tableName}`,
  );
  return Number(result.rows[0]?.count ?? 0);
}

async function countView(
  viewName: 'ready_questions' | 'manual_review_questions',
) {
  const result = await pool.query<{ count: string }>(
    `SELECT COUNT(*)::bigint AS count FROM ${viewName}`,
  );
  return [{ count: BigInt(result.rows[0]?.count ?? 0) }];
}

export const Prisma = {
  sql(strings: TemplateStringsArray) {
    return strings.join('');
  },
};

export const prisma = {
  questions: {
    count: () => countFrom('questions'),
  },
  subjects: {
    count: () => countFrom('subjects'),
  },
  question_options: {
    count: () => countFrom('question_options'),
  },
  async $queryRaw(query: string | TemplateStringsArray) {
    const sql = Array.isArray(query) ? query.join('') : String(query);

    if (sql.includes('ready_questions')) {
      return countView('ready_questions');
    }

    if (sql.includes('manual_review_questions')) {
      return countView('manual_review_questions');
    }

    await pool.query('SELECT 1');
    return [{ '?column?': 1 }];
  },
  async $disconnect() {
    if (poolClosed) {
      return;
    }

    poolClosed = true;
    await pool.end();
  },
};
