import { prisma } from '@question-bank/database';

const baseUrl = 'http://localhost:4000/api/v1';
const username = `admin_content_smoke_${Date.now()}`;
const password = 'StrongPass123!';

async function main() {
  let userId: string | undefined;
  let questionId: string | undefined;

  try {
    const register = await postJson('/auth/register', {
      username,
      password,
      displayName: 'Admin Content Smoke',
    });
    const token = register.accessToken as string;
    userId = await grantAdminRole();

    const denied = await fetch(`${baseUrl}/admin/questions`, {
      headers: { authorization: `Bearer bad-token` },
    });
    if (denied.status !== 401) {
      throw new Error(
        `Expected invalid token to be rejected, got ${denied.status}`,
      );
    }

    const questions = await getJson('/admin/questions?limit=1', token);
    const first = questions.items?.[0];
    if (!first?.id) {
      throw new Error('Admin questions endpoint returned no questions.');
    }
    questionId = first.id as string;
    const before = await prisma.questions.findUniqueOrThrow({
      where: { id: BigInt(questionId) },
      select: { question_text: true },
    });

    const override = await patchJson(
      `/admin/questions/${questionId}/status`,
      {
        statusOverride: 'NEEDS_REVIEW',
        explanationOverride: 'Smoke override only',
      },
      token,
    );
    const after = await prisma.questions.findUniqueOrThrow({
      where: { id: BigInt(questionId) },
      select: { question_text: true },
    });
    if (after.question_text !== before.question_text) {
      throw new Error('Legacy question text changed unexpectedly.');
    }

    const users = await getJson('/admin/users?limit=5', token);
    const audit = await getJson('/admin/audit-logs?limit=5', token);

    const report = {
      questionsEndpoint: questions.items.length === 1,
      overrideCreated: Boolean(override.id),
      legacyQuestionTextUnchanged: after.question_text === before.question_text,
      usersEndpoint: Array.isArray(users.items),
      auditEndpoint: Array.isArray(audit.items),
      safePayload: !JSON.stringify({ questions, users, audit }).match(
        /passwordHash|refreshTokenHash|DATABASE_URL|REDIS_URL/,
      ),
    };
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await cleanup(userId, questionId);
  }
}

async function grantAdminRole() {
  const [user, role] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { username },
      select: { id: true },
    }),
    prisma.role.findUniqueOrThrow({
      where: { slug: 'admin' },
      select: { id: true },
    }),
  ]);
  await prisma.userRole.createMany({
    data: [{ userId: user.id, roleId: role.id }],
    skipDuplicates: true,
  });
  return user.id;
}

async function getJson(path: string, token: string) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(`GET ${path} failed: ${response.status}`);
  return response.json() as Promise<any>;
}

async function postJson(path: string, body: unknown, token?: string) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`POST ${path} failed: ${response.status}`);
  return response.json() as Promise<any>;
}

async function patchJson(path: string, body: unknown, token: string) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`PATCH ${path} failed: ${response.status}`);
  return response.json() as Promise<any>;
}

async function cleanup(userId?: string, questionId?: string) {
  if (questionId) {
    await prisma.questionOverride.deleteMany({
      where: { questionId: BigInt(questionId) },
    });
  }
  if (userId) {
    await prisma.catalogAuditLog.deleteMany({ where: { actorUserId: userId } });
    await prisma.userSession.deleteMany({ where: { userId } });
    await prisma.userRole.deleteMany({ where: { userId } });
    await prisma.auditLog.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
  }
  await prisma.$disconnect();
}

await main();
