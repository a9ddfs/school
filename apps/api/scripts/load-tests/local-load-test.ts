import { io } from 'socket.io-client';
import { prisma } from '@question-bank/database';

const apiOrigin = process.env.API_URL ?? 'http://localhost:4000';
const apiBaseUrl = `${apiOrigin}/api/v1`;
const socketUrl = `${apiOrigin}/challenges`;
const userCount = Math.min(Number(process.env.LOAD_USERS ?? 20), 100);
const concurrency = Math.min(Number(process.env.LOAD_CONCURRENCY ?? 10), 20);
const runId = `${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
const usernamePrefix = `load_test_${runId}_`;

interface Session {
  username: string;
  password: string;
  token: string;
}

interface Metric {
  name: string;
  count: number;
  ok: number;
  failed: number;
  avgMs: number;
  maxMs: number;
}

const metrics = new Map<string, number[]>();
const failures = new Map<string, number>();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Local load tests cannot run in production.');
  }

  const sessions: Session[] = [];
  try {
    const created = await mapLimit(
      Array.from({ length: userCount }, (_, index) => index),
      concurrency,
      (index) => measure('register', () => register(index)),
    );
    sessions.push(...created);

    const scope = await measure('catalog_read', () =>
      catalogScope(sessions[0].token),
    );

    await mapLimit(sessions, concurrency, async (session) => {
      const attempt = await measure('exam_attempt_create', () =>
        postJson(
          '/exams/attempts',
          {
            mode: 'TRAINING',
            scopeType: 'SUBJECT',
            gradeId: scope.gradeId,
            subjectId: scope.subjectId,
            questionCount: 1,
          },
          session.token,
        ),
      );
      const question = attempt.questions?.[0];
      const option = question?.question?.options?.[0];
      if (!question?.attemptQuestionId || !option?.id) {
        throw new Error('Attempt did not include an answerable question.');
      }
      await measure('answer_submit', () =>
        postJson(
          `/exams/attempts/${attempt.id}/answers`,
          {
            attemptQuestionId: question.attemptQuestionId,
            selectedOptionId: option.id,
            responseTimeMs: 500,
          },
          session.token,
        ),
      );
    });

    await mapLimit(sessions, concurrency, (session) =>
      measure('leaderboard_read', () =>
        getJson('/gamification/leaderboards?period=ALL_TIME&limit=20', session.token),
      ),
    );

    await mapLimit(sessions, concurrency, (session) =>
      measure('socket_connection', () => socketPing(session.token)),
    );

    await measure('live_room_basic_flow', () =>
      liveRoomBasicFlow(sessions[0].token),
    );

    await measure('login_limit', () => loginLimitProbe(sessions[0]));

    console.log(JSON.stringify(report(), null, 2));
  } finally {
    await cleanupLoadUsers();
  }
}

async function register(index: number): Promise<Session> {
  const username = `${usernamePrefix}${index}`;
  const password = `LoadTest-${runId}-${index}!`;
  const response = await postJson('/auth/register', {
    username,
    password,
    displayName: `Load Test ${index}`,
  });
  return { username, password, token: response.accessToken as string };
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

async function socketPing(token: string) {
  const socket = io(socketUrl, {
    path: '/socket.io',
    transports: ['websocket'],
    timeout: 10000,
    reconnection: false,
    forceNew: true,
    auth: { accessToken: token },
  });

  try {
    await once(socket, 'realtime:connected');
    const requestId = `load-${Date.now()}`;
    socket.emit('health:ping', { requestId });
    const pong = await once(socket, 'health:pong');
    if (pong.requestId !== requestId) {
      throw new Error('Socket pong requestId mismatch.');
    }
  } finally {
    socket.close();
  }
}

async function liveRoomBasicFlow(token: string) {
  const challenge = await postJson(
    '/challenges',
    {
      type: 'FRIEND_LIVE',
      questionCount: 1,
      durationSeconds: 60,
      maxPlayers: 2,
      title: 'Local load test challenge',
    },
    token,
  );
  const socket = io(socketUrl, {
    path: '/socket.io',
    transports: ['websocket'],
    timeout: 10000,
    reconnection: false,
    forceNew: true,
    auth: { accessToken: token },
  });

  try {
    await once(socket, 'realtime:connected');
    socket.emit('challenge:state', { challengeId: challenge.id });
    const state = await once(socket, 'challenge:joined');
    if (!state.id) {
      throw new Error('Live room state was empty.');
    }
  } finally {
    socket.close();
  }
}

async function loginLimitProbe(session: Session) {
  let lastStatus = 0;
  for (let index = 0; index < 6; index += 1) {
    const response = await fetch(`${apiBaseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        identifier: session.username,
        password: `wrong-${index}`,
      }),
    });
    lastStatus = response.status;
  }
  if (lastStatus !== 429 && lastStatus !== 401) {
    throw new Error(`Unexpected login limit status: ${lastStatus}`);
  }
  return { lastStatus };
}

async function getJson(path: string, token: string) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error(`GET ${path} failed: ${response.status}`);
  }
  return response.json() as Promise<any>;
}

async function postJson(path: string, body: unknown, token?: string) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`POST ${path} failed: ${response.status}`);
  }
  return response.json() as Promise<any>;
}

function once(socket: ReturnType<typeof io>, eventName: string) {
  return new Promise<any>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error(`${eventName} timed out`)),
      10000,
    );
    socket.once(eventName, (payload) => {
      clearTimeout(timeout);
      resolve(payload);
    });
    socket.once('connect_error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    socket.once('realtime:error', (payload) => {
      clearTimeout(timeout);
      reject(new Error(`Realtime error: ${payload?.code ?? 'unknown'}`));
    });
  });
}

async function measure<T>(name: string, action: () => Promise<T>): Promise<T> {
  const started = performance.now();
  try {
    const result = await action();
    const duration = performance.now() - started;
    metrics.set(name, [...(metrics.get(name) ?? []), duration]);
    return result;
  } catch (error) {
    failures.set(name, (failures.get(name) ?? 0) + 1);
    throw error;
  }
}

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  mapper: (item: T) => Promise<R>,
) {
  const results: R[] = [];
  for (let index = 0; index < items.length; index += limit) {
    const chunk = items.slice(index, index + limit);
    results.push(...(await Promise.all(chunk.map(mapper))));
  }
  return results;
}

function report() {
  const rows: Metric[] = [...metrics.entries()].map(([name, values]) => {
    const total = values.reduce((sum, value) => sum + value, 0);
    return {
      name,
      count: values.length,
      ok: values.length,
      failed: failures.get(name) ?? 0,
      avgMs: Math.round(total / values.length),
      maxMs: Math.round(Math.max(...values)),
    };
  });

  return {
    users: userCount,
    concurrency,
    apiOrigin,
    metrics: rows,
    failures: Object.fromEntries(failures),
    safePayload: true,
  };
}

async function cleanupLoadUsers() {
  const users = await prisma.user.findMany({
    where: { username: { startsWith: usernamePrefix } },
    select: { id: true },
  });
  const userIds = users.map((user) => user.id);
  if (userIds.length === 0) {
    await prisma.$disconnect();
    return;
  }

  await prisma.challengeInvite.deleteMany({
    where: { OR: [{ inviterId: { in: userIds } }, { inviteeId: { in: userIds } }] },
  });
  await prisma.challengeAnswer.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.challengeResult.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.challengeParticipant.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.challenge.deleteMany({ where: { createdByUserId: { in: userIds } } });
  await prisma.studentAnswer.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.studentWrongAnswer.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.examAttempt.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.pointsTransaction.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.studentPointsBalance.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.userAchievement.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.auditLog.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.userSession.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.userRole.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
}

await main();
