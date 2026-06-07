import { prisma } from '@question-bank/database';

const baseUrl = 'http://localhost:4000/api/v1';
const username = `gamification_smoke_${Date.now()}`;
const password = 'StrongPass123!';

async function main() {
  try {
    const register = await postJson('/auth/register', {
      username,
      password,
      displayName: 'Gamification Smoke',
    });
    const token = register.accessToken as string;
    const catalog = await catalogScope(token);

    const initial = await getJson('/gamification/me', token);
    const attempt = await postJson(
      '/exams/attempts',
      {
        mode: 'TRAINING',
        scopeType: 'SUBJECT',
        gradeId: catalog.gradeId,
        subjectId: catalog.subjectId,
        questionCount: 1,
      },
      token,
    );
    await postJson(`/exams/attempts/${attempt.id}/finish`, {}, token);
    const afterFinish = await getJson('/gamification/me', token);
    const achievements = await getJson('/gamification/achievements', token);
    const leaderboard = await getJson(
      '/gamification/leaderboards?period=ALL_TIME&limit=10',
      token,
    );

    const report = {
      initialPoints: initial.balance.totalPoints,
      pointsAfterFinish: afterFinish.balance.totalPoints,
      achievementsAvailable: Array.isArray(achievements)
        ? achievements.length
        : 0,
      leaderboardItems: leaderboard.items?.length ?? 0,
      currentRank: leaderboard.currentStudent?.rank ?? null,
      safePayload: !JSON.stringify({
        initial,
        afterFinish,
        achievements,
        leaderboard,
      }).match(
        /passwordHash|refreshTokenHash|DATABASE_URL|REDIS_URL|correct_answer/,
      ),
    };
    if (report.pointsAfterFinish <= report.initialPoints) {
      throw new Error('Expected points to increase after finishing attempt.');
    }
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await cleanup();
  }
}

async function catalogScope(token: string) {
  const grades = (await getJson('/catalog/grades', token)) as Array<{
    id: string;
    slug: string;
  }>;
  const grade =
    grades.find((item) => item.slug === 'third-secondary') ?? grades[0];
  const subjects = (await getJson(
    `/catalog/grades/${grade.id}/subjects`,
    token,
  )) as Array<{ id: string }>;
  return { gradeId: grade.id, subjectId: subjects[0].id };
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

async function cleanup() {
  const users = await prisma.user.findMany({
    where: { username: { startsWith: 'gamification_smoke_' } },
    select: { id: true },
  });
  const userIds = users.map((user) => user.id);
  if (userIds.length > 0) {
    await prisma.pointsTransaction.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.studentPointsBalance.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.userAchievement.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.studentAnswer.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.examAttempt.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.auditLog.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }
  await prisma.$disconnect();
}

await main();
