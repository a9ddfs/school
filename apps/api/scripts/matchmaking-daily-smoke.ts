import { prisma } from '@question-bank/database';

const baseUrl = 'http://localhost:4000/api/v1';
const username = `matchmaking_smoke_${Date.now()}`;
const password = 'StrongPass123!';

async function main() {
  try {
    const register = await postJson('/auth/register', {
      username,
      password,
      displayName: 'Matchmaking Smoke',
    });
    const token = register.accessToken as string;
    const catalog = await catalogScope(token);

    const waiting = await postJson(
      '/matchmaking/join',
      { gradeId: catalog.gradeId, subjectId: catalog.subjectId },
      token,
    );
    const cancel = await postJson(
      '/matchmaking/cancel',
      { gradeId: catalog.gradeId, subjectId: catalog.subjectId },
      token,
    );
    const daily = await getJson(
      `/daily-challenges?gradeId=${catalog.gradeId}&subjectId=${catalog.subjectId}`,
      token,
    );
    const attempt = await postJson(
      '/daily-challenges/attempts',
      { gradeId: catalog.gradeId, subjectId: catalog.subjectId, official: true },
      token,
    );

    console.log(
      JSON.stringify(
        {
          matchmakingWaiting: waiting.matched === false,
          matchmakingCancelled: cancel.status === 'cancelled',
          dailyQuestions: daily.questions?.length ?? 0,
          dailyAttemptCreated: Boolean(attempt.challenge?.id),
          safePayload: !JSON.stringify({ daily, attempt }).match(
            /correct_answer|correctAnswer|explanation|isCorrect/,
          ),
        },
        null,
        2,
      ),
    );
  } finally {
    await cleanup();
  }
}

async function catalogScope(token: string) {
  const grades = (await getJson('/catalog/grades', token)) as Array<{
    id: string;
    slug: string;
  }>;
  const grade = grades.find((item) => item.slug === 'third-secondary') ?? grades[0];
  const subjects = (await getJson(`/catalog/grades/${grade.id}/subjects`, token)) as Array<{
    id: string;
  }>;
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
    where: { username: { startsWith: 'matchmaking_smoke_' } },
    select: { id: true },
  });
  const userIds = users.map((user) => user.id);
  if (userIds.length > 0) {
    await prisma.dailyChallengeAttempt.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.matchmakingHistory.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.challenge.deleteMany({
      where: { createdByUserId: { in: userIds } },
    });
    await prisma.auditLog.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }
  await prisma.$disconnect();
}

await main();
