/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call */
import crypto from 'node:crypto';
import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { Pool } from 'pg';

loadEnv({ path: path.resolve(__dirname, '../../../../.env'), quiet: true });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required for database e2e tests.');
}

const pool = new Pool({ connectionString, allowExitOnIdle: true });
let poolClosed = false;

export const AuditSeverity = {
  INFO: 'INFO',
  WARNING: 'WARNING',
  CRITICAL: 'CRITICAL',
} as const;
export const SessionRevocationReason = {
  LOGOUT: 'LOGOUT',
  LOGOUT_ALL: 'LOGOUT_ALL',
  ROTATED: 'ROTATED',
  REUSE_DETECTED: 'REUSE_DETECTED',
  ADMIN_REVOKED: 'ADMIN_REVOKED',
  EXPIRED: 'EXPIRED',
} as const;
export const UserStatus = {
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DISABLED: 'DISABLED',
} as const;
export const CatalogStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  ARCHIVED: 'ARCHIVED',
} as const;
export const ClassificationStatus = {
  UNCLASSIFIED: 'UNCLASSIFIED',
  PARTIALLY_CLASSIFIED: 'PARTIALLY_CLASSIFIED',
  CLASSIFIED: 'CLASSIFIED',
  NEEDS_REVIEW: 'NEEDS_REVIEW',
} as const;
export const ClassificationSource = {
  MANUAL: 'MANUAL',
  IMPORTED: 'IMPORTED',
  LEGACY_SUBJECT_MAPPING: 'LEGACY_SUBJECT_MAPPING',
  AUTOMATED_SUGGESTION: 'AUTOMATED_SUGGESTION',
} as const;
export const ExamAttemptMode = {
  TRAINING: 'TRAINING',
  EXAM: 'EXAM',
} as const;
export const ExamScopeType = {
  SUBJECT: 'SUBJECT',
  UNIT: 'UNIT',
  LESSON: 'LESSON',
  RANDOM: 'RANDOM',
  WRONG_ANSWERS: 'WRONG_ANSWERS',
} as const;
export const ExamAttemptStatus = {
  IN_PROGRESS: 'IN_PROGRESS',
  FINISHED: 'FINISHED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
} as const;
export const ExamAnswerStatus = {
  CORRECT: 'CORRECT',
  INCORRECT: 'INCORRECT',
  SKIPPED: 'SKIPPED',
} as const;
export const WrongAnswerStatus = {
  ACTIVE: 'ACTIVE',
  MASTERED: 'MASTERED',
} as const;
export const ProfileVisibility = {
  PRIVATE: 'PRIVATE',
  FRIENDS: 'FRIENDS',
  PUBLIC: 'PUBLIC',
} as const;
export const FavoriteQuestionStatus = {
  ACTIVE: 'ACTIVE',
  ARCHIVED: 'ARCHIVED',
} as const;
export const ProgressMasteryLevel = {
  NEW: 'NEW',
  LEARNING: 'LEARNING',
  PRACTICING: 'PRACTICING',
  MASTERED: 'MASTERED',
} as const;
export const MinisterialModelStatus = {
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
} as const;
export const MinisterialExamRound = {
  FIRST: 'FIRST',
  SECOND: 'SECOND',
  THIRD: 'THIRD',
  SPECIAL: 'SPECIAL',
} as const;
export const MinisterialModelAttemptStatus = {
  STARTED: 'STARTED',
  FINISHED: 'FINISHED',
  CANCELLED: 'CANCELLED',
} as const;
export const ChallengeType = {
  FRIEND_LIVE: 'FRIEND_LIVE',
  FRIEND_ASYNC: 'FRIEND_ASYNC',
  GROUP_LIVE: 'GROUP_LIVE',
  RANDOM_MATCH: 'RANDOM_MATCH',
  DAILY: 'DAILY',
} as const;
export const ChallengeStatus = {
  WAITING: 'WAITING',
  IN_PROGRESS: 'IN_PROGRESS',
  FINISHED: 'FINISHED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
} as const;
export const ChallengeParticipantStatus = {
  INVITED: 'INVITED',
  JOINED: 'JOINED',
  READY: 'READY',
  LEFT: 'LEFT',
  DISCONNECTED: 'DISCONNECTED',
  FINISHED: 'FINISHED',
} as const;
export const ChallengeQuestionStatus = {
  PENDING: 'PENDING',
  ACTIVE: 'ACTIVE',
  FINISHED: 'FINISHED',
} as const;
export const PointsTransactionType = {
  EXAM_FINISHED: 'EXAM_FINISHED',
  TRAINING_FINISHED: 'TRAINING_FINISHED',
  CHALLENGE_FINISHED: 'CHALLENGE_FINISHED',
  DAILY_CHALLENGE: 'DAILY_CHALLENGE',
  ACHIEVEMENT_UNLOCKED: 'ACHIEVEMENT_UNLOCKED',
  ADJUSTMENT: 'ADJUSTMENT',
} as const;
export const LeaderboardPeriod = {
  DAILY: 'DAILY',
  WEEKLY: 'WEEKLY',
  MONTHLY: 'MONTHLY',
  ALL_TIME: 'ALL_TIME',
} as const;
export const AchievementType = {
  FIRST_EXAM: 'FIRST_EXAM',
  FIRST_CHALLENGE: 'FIRST_CHALLENGE',
  FIVE_DAY_STREAK: 'FIVE_DAY_STREAK',
  TEN_EXAMS: 'TEN_EXAMS',
  MASTER_TEN_WRONG_QUESTIONS: 'MASTER_TEN_WRONG_QUESTIONS',
  FIVE_WINS: 'FIVE_WINS',
  HUNDRED_CORRECT_ANSWERS: 'HUNDRED_CORRECT_ANSWERS',
} as const;
export const NotificationType = {
  ASYNC_CHALLENGE_RESULT: 'ASYNC_CHALLENGE_RESULT',
  ACHIEVEMENT_UNLOCKED: 'ACHIEVEMENT_UNLOCKED',
  DAILY_CHALLENGE: 'DAILY_CHALLENGE',
  CHALLENGE_INVITE: 'CHALLENGE_INVITE',
  REMINDER: 'REMINDER',
} as const;
export const NotificationStatus = {
  UNREAD: 'UNREAD',
  READ: 'READ',
  ARCHIVED: 'ARCHIVED',
} as const;
export const Prisma = {
  PrismaClientKnownRequestError: class PrismaClientKnownRequestError extends Error {
    code: string;

    constructor(message: string, code: string) {
      super(message);
      this.code = code;
    }
  },
  sql(strings: TemplateStringsArray) {
    return strings.join('');
  },
};

async function countFrom(tableName: string) {
  const result = await pool.query<{ count: string }>(
    `SELECT COUNT(*) AS count FROM ${tableName}`,
  );
  return Number(result.rows[0]?.count ?? 0);
}

async function findUserById(id: string) {
  const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return result.rows[0] ? userRow(result.rows[0]) : null;
}

async function findUserByUsernamePrefix(prefix: string) {
  const result = await pool.query(
    'SELECT id FROM users WHERE username LIKE $1',
    [`${prefix}%`],
  );
  return result.rows.map((row: { id: string }) => row.id);
}

async function userWithRoles(user: Record<string, unknown>) {
  const rolesResult = await pool.query(
    `
    SELECT r.id, r.slug, r.name, p.id AS permission_id, p.code AS permission_code, p.name AS permission_name
    FROM user_roles ur
    JOIN roles r ON r.id = ur.role_id
    LEFT JOIN role_permissions rp ON rp.role_id = r.id
    LEFT JOIN permissions p ON p.id = rp.permission_id
    WHERE ur.user_id = $1
    `,
    [user.id],
  );
  const roleMap = new Map<string, any>();

  for (const row of rolesResult.rows) {
    if (!roleMap.has(row.id)) {
      roleMap.set(row.id, {
        role: {
          id: row.id,
          slug: row.slug,
          name: row.name,
          permissions: [],
        },
      });
    }

    if (row.permission_id) {
      roleMap.get(row.id).role.permissions.push({
        permission: {
          id: row.permission_id,
          code: row.permission_code,
          name: row.permission_name,
        },
      });
    }
  }

  return { ...userRow(user), roles: [...roleMap.values()] };
}

function userRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    phone: row.phone,
    displayName: row.display_name,
    passwordHash: row.password_hash,
    status: row.status,
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function sessionRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    userId: row.user_id,
    familyId: row.family_id,
    refreshTokenHash: row.refresh_token_hash,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    revocationReason: row.revocation_reason,
    replacedBySessionId: row.replaced_by_session_id,
    createdAt: row.created_at,
  };
}

function catalogItemRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    order: row.order,
  };
}

function classificationWhere(where: any) {
  const clauses: string[] = [];
  const values: unknown[] = [];

  for (const [column, value] of [
    ['qc.grade_id', where.gradeId],
    ['qc.track_id', where.trackId],
    ['qc.subject_id', where.subjectId],
    ['qc.unit_id', where.unitId],
    ['qc.lesson_id', where.lessonId],
    ['qc.status', where.status],
  ]) {
    if (value !== undefined) {
      values.push(value);
      clauses.push(`${column} = $${values.length}`);
    }
  }

  if (where.question?.review_required !== undefined) {
    values.push(where.question.review_required);
    clauses.push(`q.review_required = $${values.length}`);
  }

  if (where.question?.question_type !== undefined) {
    values.push(where.question.question_type);
    clauses.push(`q.question_type = $${values.length}`);
  }

  return {
    sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    values,
  };
}

export const prisma = {
  questions: { count: () => countFrom('questions') },
  subjects: { count: () => countFrom('subjects') },
  question_options: { count: () => countFrom('question_options') },
  educationalGrade: {
    async findMany() {
      const result = await pool.query(
        `SELECT id, slug, name, description, "order"
         FROM educational_grades
         WHERE status = 'ACTIVE'
         ORDER BY "order" ASC, name ASC`,
      );
      return result.rows.map(catalogItemRow);
    },
  },
  educationalTrack: {
    async findMany({ where }: any) {
      const result = await pool.query(
        `SELECT id, slug, name, description, "order"
         FROM educational_tracks
         WHERE grade_id = $1 AND status = 'ACTIVE'
         ORDER BY "order" ASC, name ASC`,
        [where.gradeId],
      );
      return result.rows.map(catalogItemRow);
    },
  },
  educationalSubject: {
    async findMany({ where }: any) {
      const values = [where.gradeId];
      const clauses = [`grade_id = $1`, `status = 'ACTIVE'`];
      if (where.trackId) {
        values.push(where.trackId);
        clauses.push(`track_id = $${values.length}`);
      }
      const result = await pool.query(
        `SELECT id, slug, name, description, "order"
         FROM educational_subjects
         WHERE ${clauses.join(' AND ')}
         ORDER BY "order" ASC, name ASC`,
        values,
      );
      return result.rows.map(catalogItemRow);
    },
    async findFirst({ where }: any) {
      const values = [where.id, where.gradeId];
      const clauses = ['id = $1', 'grade_id = $2'];
      if (where.trackId) {
        values.push(where.trackId);
        clauses.push(`track_id = $${values.length}`);
      }
      const result = await pool.query(
        `SELECT id FROM educational_subjects WHERE ${clauses.join(' AND ')} LIMIT 1`,
        values,
      );
      return result.rows[0] ?? null;
    },
    count: () => countFrom('educational_subjects'),
  },
  educationalUnit: {
    async findMany({ where }: any) {
      const result = await pool.query(
        `SELECT id, slug, name, description, "order"
         FROM educational_units
         WHERE subject_id = $1 AND status = 'ACTIVE'
         ORDER BY "order" ASC, name ASC`,
        [where.subjectId],
      );
      return result.rows.map(catalogItemRow);
    },
    async findFirst({ where }: any) {
      const result = await pool.query(
        'SELECT id FROM educational_units WHERE id = $1 AND subject_id = $2 LIMIT 1',
        [where.id, where.subjectId],
      );
      return result.rows[0] ?? null;
    },
    async count({ where }: any = {}) {
      if (!where?.subjectId) return countFrom('educational_units');
      const result = await pool.query<{ count: string }>(
        'SELECT COUNT(*) AS count FROM educational_units WHERE subject_id = $1',
        [where.subjectId],
      );
      return Number(result.rows[0]?.count ?? 0);
    },
  },
  educationalLesson: {
    async findMany({ where }: any) {
      const result = await pool.query(
        `SELECT id, slug, name, description, "order"
         FROM educational_lessons
         WHERE unit_id = $1 AND status = 'ACTIVE'
         ORDER BY "order" ASC, name ASC`,
        [where.unitId],
      );
      return result.rows.map(catalogItemRow);
    },
    async findFirst({ where }: any) {
      const result = await pool.query(
        'SELECT id FROM educational_lessons WHERE id = $1 AND unit_id = $2 LIMIT 1',
        [where.id, where.unitId],
      );
      return result.rows[0] ?? null;
    },
    async count({ where }: any = {}) {
      if (!where?.unit?.subjectId) return countFrom('educational_lessons');
      const result = await pool.query<{ count: string }>(
        `SELECT COUNT(*) AS count
         FROM educational_lessons el
         JOIN educational_units eu ON eu.id = el.unit_id
         WHERE eu.subject_id = $1`,
        [where.unit.subjectId],
      );
      return Number(result.rows[0]?.count ?? 0);
    },
  },
  legacySubjectMapping: {
    count: () => countFrom('legacy_subject_mappings'),
  },
  questionClassification: {
    async count({ where }: any = {}) {
      if (!where || Object.keys(where).length === 0) {
        return countFrom('question_classifications');
      }
      const built = classificationWhere(where);
      const result = await pool.query<{ count: string }>(
        `SELECT COUNT(*) AS count
         FROM question_classifications qc
         JOIN questions q ON q.id = qc.question_id
         ${built.sql}`,
        built.values,
      );
      return Number(result.rows[0]?.count ?? 0);
    },
    async groupBy({ where }: any) {
      const values = where?.subjectId ? [where.subjectId] : [];
      const clause = where?.subjectId ? 'WHERE subject_id = $1' : '';
      const result = await pool.query(
        `SELECT status, COUNT(*) AS count
         FROM question_classifications
         ${clause}
         GROUP BY status`,
        values,
      );
      return result.rows.map((row) => ({
        status: row.status,
        _count: { _all: Number(row.count) },
      }));
    },
    async findMany({ where, skip, take }: any) {
      const built = classificationWhere(where);
      const limitIndex = built.values.length + 1;
      const offsetIndex = built.values.length + 2;
      const result = await pool.query(
        `SELECT qc.status, qc.grade_id, qc.track_id, qc.subject_id, qc.unit_id, qc.lesson_id,
                q.id AS question_id, q.subject_id AS legacy_subject_id, q.question_text,
                q.question_type, q.model_number, q.model_code, q.source_reference
         FROM question_classifications qc
         JOIN questions q ON q.id = qc.question_id
         ${built.sql}
         ORDER BY qc.question_id ASC
         LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
        [...built.values, take, skip],
      );

      const questionIds = result.rows.map((row) => row.question_id);
      const optionsByQuestion = new Map<string, any[]>();
      if (questionIds.length > 0) {
        const options = await pool.query(
          `SELECT question_id, option_key, option_text, sort_order
           FROM question_options
           WHERE question_id = ANY($1)
           ORDER BY question_id ASC, sort_order ASC`,
          [questionIds],
        );
        for (const option of options.rows) {
          const key = String(option.question_id);
          optionsByQuestion.set(key, [
            ...(optionsByQuestion.get(key) ?? []),
            option,
          ]);
        }
      }

      return result.rows.map((row) => ({
        status: row.status,
        gradeId: row.grade_id,
        trackId: row.track_id,
        subjectId: row.subject_id,
        unitId: row.unit_id,
        lessonId: row.lesson_id,
        question: {
          id: BigInt(row.question_id),
          subject_id: BigInt(row.legacy_subject_id),
          question_text: row.question_text,
          question_type: row.question_type,
          model_number: row.model_number,
          model_code: row.model_code,
          source_reference: row.source_reference,
          question_options:
            optionsByQuestion.get(String(row.question_id)) ?? [],
        },
      }));
    },
  },
  async $queryRaw(query: string | TemplateStringsArray) {
    const sql = Array.isArray(query) ? query.join('') : String(query);
    if (sql.includes('ready_questions')) {
      return [{ count: BigInt(await countFrom('ready_questions')) }];
    }
    if (sql.includes('manual_review_questions')) {
      return [{ count: BigInt(await countFrom('manual_review_questions')) }];
    }
    await pool.query('SELECT 1');
    return [{ '?column?': 1 }];
  },
  user: {
    async findMany({ where, select }: any = {}) {
      const ids = where?.id?.in ?? [];
      if (ids.length === 0) return [];
      const result = await pool.query(
        'SELECT id, username, display_name FROM users WHERE id = ANY($1)',
        [ids],
      );
      return result.rows.map((row) => ({
        id: row.id,
        ...(select?.username ? { username: row.username } : {}),
        ...(select?.displayName ? { displayName: row.display_name } : {}),
      }));
    },
    async findFirst({ where, include }: any) {
      const identifiers = where.OR.map(
        (item: any) => item.username ?? item.email,
      );
      const result = await pool.query(
        'SELECT * FROM users WHERE username = ANY($1) OR email = ANY($1) LIMIT 1',
        [identifiers],
      );
      if (!result.rows[0]) return null;
      return include ? userWithRoles(result.rows[0]) : userRow(result.rows[0]);
    },
    async findUnique({ where, include }: any) {
      const user = await findUserById(where.id);
      if (!user) return null;
      return include ? userWithRoles(user) : user;
    },
    async create({ data, include }: any) {
      const id = crypto.randomUUID();
      const result = await pool.query(
        `INSERT INTO users (id, username, email, display_name, password_hash, status)
         VALUES ($1, $2, $3, $4, $5, 'ACTIVE') RETURNING *`,
        [
          id,
          data.username,
          data.email ?? null,
          data.displayName,
          data.passwordHash,
        ],
      );
      if (data.roles?.create?.roleId) {
        await pool.query(
          'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [id, data.roles.create.roleId],
        );
      }
      return include ? userWithRoles(result.rows[0]) : userRow(result.rows[0]);
    },
    async update({ where, data }: any) {
      const result = await pool.query(
        'UPDATE users SET last_login_at = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
        [where.id, data.lastLoginAt],
      );
      return userRow(result.rows[0]);
    },
    async deleteMany({ where }: any) {
      const prefix = where.username.startsWith;
      const result = await pool.query(
        'DELETE FROM users WHERE username LIKE $1',
        [`${prefix}%`],
      );
      return { count: result.rowCount ?? 0 };
    },
  },
  role: {
    async findUniqueOrThrow({ where, include }: any) {
      const result = await pool.query('SELECT * FROM roles WHERE slug = $1', [
        where.slug,
      ]);
      if (!result.rows[0]) throw new Error('Role not found');
      const role = {
        id: result.rows[0].id,
        slug: result.rows[0].slug,
        name: result.rows[0].name,
      };
      if (!include) return role;
      const permissions = await pool.query(
        `SELECT p.* FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = $1`,
        [role.id],
      );
      return {
        ...role,
        permissions: permissions.rows.map((permission) => ({
          permission: {
            id: permission.id,
            code: permission.code,
            name: permission.name,
          },
        })),
      };
    },
  },
  userSession: {
    async create({ data }: any) {
      const id = crypto.randomUUID();
      const result = await pool.query(
        `INSERT INTO user_sessions (id, user_id, family_id, refresh_token_hash, expires_at, ip_hash, user_agent_hash)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [
          id,
          data.userId,
          data.familyId,
          data.refreshTokenHash,
          data.expiresAt,
          data.ipHash ?? null,
          data.userAgentHash ?? null,
        ],
      );
      return sessionRow(result.rows[0]);
    },
    async findUnique({ where, include }: any) {
      const column = where.id ? 'id' : 'refresh_token_hash';
      const value = where.id ?? where.refreshTokenHash;
      const result = await pool.query(
        `SELECT * FROM user_sessions WHERE ${column} = $1`,
        [value],
      );
      if (!result.rows[0]) return null;
      const session = sessionRow(result.rows[0]);
      if (include?.user) {
        return {
          ...session,
          user: await userWithRoles(
            (
              await pool.query('SELECT * FROM users WHERE id = $1', [
                session.userId,
              ])
            ).rows[0],
          ),
        };
      }
      return session;
    },
    async update({ where, data }: any) {
      const result = await pool.query(
        `UPDATE user_sessions
         SET revoked_at = $2, revocation_reason = $3, replaced_by_session_id = $4, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 RETURNING *`,
        [
          where.id,
          data.revokedAt ?? null,
          data.revocationReason ?? null,
          data.replacedBySessionId ?? null,
        ],
      );
      return sessionRow(result.rows[0]);
    },
    async updateMany({ where, data }: any) {
      const clauses = [];
      const values: unknown[] = [];
      if (where.id) {
        values.push(where.id);
        clauses.push(`id = $${values.length}`);
      }
      if (where.userId) {
        values.push(where.userId);
        clauses.push(`user_id = $${values.length}`);
      }
      if (where.familyId) {
        values.push(where.familyId);
        clauses.push(`family_id = $${values.length}`);
      }
      if (where.revokedAt === null) clauses.push('revoked_at IS NULL');
      values.push(data.revokedAt, data.revocationReason);
      const result = await pool.query(
        `UPDATE user_sessions SET revoked_at = $${values.length - 1}, revocation_reason = $${values.length}, updated_at = CURRENT_TIMESTAMP WHERE ${clauses.join(' AND ')}`,
        values,
      );
      return { count: result.rowCount ?? 0 };
    },
    async findMany({ where }: any) {
      const result = await pool.query(
        'SELECT * FROM user_sessions WHERE user_id = $1 AND revoked_at IS NULL ORDER BY created_at DESC',
        [where.userId],
      );
      return result.rows.map(sessionRow);
    },
    async deleteMany({ where }: any) {
      const ids = await findUserByUsernamePrefix(
        where.user.username.startsWith,
      );
      if (ids.length === 0) return { count: 0 };
      const result = await pool.query(
        'DELETE FROM user_sessions WHERE user_id = ANY($1)',
        [ids],
      );
      return { count: result.rowCount ?? 0 };
    },
  },
  userRole: {
    async deleteMany({ where }: any) {
      const ids = await findUserByUsernamePrefix(
        where.user.username.startsWith,
      );
      if (ids.length === 0) return { count: 0 };
      const result = await pool.query(
        'DELETE FROM user_roles WHERE user_id = ANY($1)',
        [ids],
      );
      return { count: result.rowCount ?? 0 };
    },
  },
  auditLog: {
    async create({ data }: any) {
      await pool.query(
        `INSERT INTO audit_logs (id, user_id, event, severity, ip_hash, user_agent_hash, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          crypto.randomUUID(),
          data.userId ?? null,
          data.event,
          data.severity ?? 'INFO',
          data.ipHash ?? null,
          data.userAgentHash ?? null,
          JSON.stringify(data.metadata ?? {}),
        ],
      );
    },
    async deleteMany({ where }: any) {
      const ids = await findUserByUsernamePrefix(
        where.user.username.startsWith,
      );
      if (ids.length === 0) return { count: 0 };
      const result = await pool.query(
        'DELETE FROM audit_logs WHERE user_id = ANY($1)',
        [ids],
      );
      return { count: result.rowCount ?? 0 };
    },
  },
  studentPointsBalance: {
    async upsert({ where, create, select }: any) {
      const existing = await pool.query(
        'SELECT * FROM student_points_balances WHERE user_id = $1',
        [where.userId],
      );
      const row =
        existing.rows[0] ??
        (
          await pool.query(
            `INSERT INTO student_points_balances (id, user_id, total_points, level)
             VALUES ($1, $2, $3, $4) RETURNING *`,
            [
              crypto.randomUUID(),
              create.userId,
              create.totalPoints ?? 0,
              create.level ?? 1,
            ],
          )
        ).rows[0];
      return selectStudentPointsBalance(row, select);
    },
    async deleteMany({ where }: any) {
      const result = await pool.query(
        'DELETE FROM student_points_balances WHERE user_id = ANY($1)',
        [where.userId.in],
      );
      return { count: result.rowCount ?? 0 };
    },
    count: () => countFrom('student_points_balances'),
  },
  pointsTransaction: {
    async findMany({ where, take }: any = {}) {
      const values: unknown[] = [];
      const clauses: string[] = [];
      if (where?.userId) {
        values.push(where.userId);
        clauses.push(`user_id = $${values.length}`);
      }
      const limit = take ?? 10;
      values.push(limit);
      const result = await pool.query(
        `SELECT id, type, points, source_type, source_id, created_at
         FROM points_transactions
         ${clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''}
         ORDER BY created_at DESC
         LIMIT $${values.length}`,
        values,
      );
      return result.rows.map((row) => ({
        id: row.id,
        type: row.type,
        points: row.points,
        sourceType: row.source_type,
        sourceId: row.source_id,
        createdAt: row.created_at,
      }));
    },
    async groupBy() {
      const result = await pool.query(
        `SELECT user_id, SUM(points) AS points
         FROM points_transactions
         GROUP BY user_id`,
      );
      return result.rows.map((row) => ({
        userId: row.user_id,
        _sum: { points: Number(row.points) },
      }));
    },
    async findUnique({ where }: any) {
      const result = await pool.query(
        'SELECT * FROM points_transactions WHERE idempotency_key = $1 LIMIT 1',
        [where.idempotencyKey],
      );
      return result.rows[0] ?? null;
    },
    async deleteMany({ where }: any) {
      const result = await pool.query(
        'DELETE FROM points_transactions WHERE user_id = ANY($1)',
        [where.userId.in],
      );
      return { count: result.rowCount ?? 0 };
    },
    count: () => countFrom('points_transactions'),
  },
  achievement: {
    async upsert({ where, update, create }: any) {
      const existing = await pool.query(
        'SELECT * FROM achievements WHERE code = $1',
        [where.code],
      );
      if (existing.rows[0]) {
        const result = await pool.query(
          `UPDATE achievements
           SET type = $2, title = $3, description = $4, points = $5, is_active = $6, updated_at = CURRENT_TIMESTAMP
           WHERE code = $1 RETURNING *`,
          [
            where.code,
            update.type,
            update.title,
            update.description,
            update.points,
            update.isActive,
          ],
        );
        return achievementRow(result.rows[0]);
      }
      const result = await pool.query(
        `INSERT INTO achievements (id, code, type, title, description, points, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, true) RETURNING *`,
        [
          crypto.randomUUID(),
          create.code,
          create.type,
          create.title,
          create.description,
          create.points,
        ],
      );
      return achievementRow(result.rows[0]);
    },
    async findMany() {
      const result = await pool.query(
        'SELECT * FROM achievements WHERE is_active = true ORDER BY created_at ASC',
      );
      return result.rows.map(achievementRow);
    },
    async findFirst({ where }: any) {
      const result = await pool.query(
        'SELECT * FROM achievements WHERE type = $1 AND is_active = $2 LIMIT 1',
        [where.type, where.isActive],
      );
      return result.rows[0] ? achievementRow(result.rows[0]) : null;
    },
    count: () => countFrom('achievements'),
  },
  userAchievement: {
    async findMany({ where, include, select }: any) {
      const result = await pool.query(
        `SELECT ua.*, a.code, a.type, a.title, a.description, a.points
         FROM user_achievements ua
         JOIN achievements a ON a.id = ua.achievement_id
         WHERE ua.user_id = $1
         ORDER BY ua.unlocked_at DESC`,
        [where.userId],
      );
      return result.rows.map((row) => {
        if (select?.achievementId) {
          return {
            achievementId: row.achievement_id,
            unlockedAt: row.unlocked_at,
          };
        }
        return {
          id: row.id,
          userId: row.user_id,
          achievementId: row.achievement_id,
          unlockedAt: row.unlocked_at,
          ...(include?.achievement
            ? {
                achievement: {
                  id: row.achievement_id,
                  code: row.code,
                  type: row.type,
                  title: row.title,
                  description: row.description,
                  points: row.points,
                },
              }
            : {}),
        };
      });
    },
    async create({ data }: any) {
      try {
        const result = await pool.query(
          `INSERT INTO user_achievements (id, user_id, achievement_id)
           VALUES ($1, $2, $3) RETURNING *`,
          [crypto.randomUUID(), data.userId, data.achievementId],
        );
        return result.rows[0];
      } catch {
        throw new Prisma.PrismaClientKnownRequestError(
          'Unique constraint',
          'P2002',
        );
      }
    },
    async deleteMany({ where }: any) {
      const result = await pool.query(
        'DELETE FROM user_achievements WHERE user_id = ANY($1)',
        [where.userId.in],
      );
      return { count: result.rowCount ?? 0 };
    },
    count: () => countFrom('user_achievements'),
  },
  leaderboardSnapshot: {
    count: () => countFrom('leaderboard_snapshots'),
  },
  async $disconnect() {
    if (poolClosed) return;
    poolClosed = true;
    await pool.end();
  },
};

export type PrismaClient = typeof prisma;

function selectStudentPointsBalance(row: Record<string, unknown>, select: any) {
  return {
    ...(select?.totalPoints ? { totalPoints: row.total_points } : {}),
    ...(select?.level ? { level: row.level } : {}),
    ...(select?.updatedAt ? { updatedAt: row.updated_at } : {}),
  };
}

function achievementRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    title: row.title,
    description: row.description,
    points: row.points,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
