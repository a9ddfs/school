import { io } from 'socket.io-client';
import { prisma } from '@question-bank/database';

const baseUrl = 'http://localhost:4000/api/v1';
const socketUrl = 'http://localhost:4000/challenges';
const username = `challenge_smoke_${Date.now()}`;
const password = 'StrongPass123!';

async function main() {
  try {
    const register = await postJson('/auth/register', {
      username,
      password,
      displayName: 'Challenge Smoke',
    });
    const token = register.accessToken as string;
    const create = await postJson(
      '/challenges',
      {
        type: 'FRIEND_LIVE',
        questionCount: 1,
        durationSeconds: 60,
        maxPlayers: 2,
        title: 'Challenge smoke',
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

    await once(socket, 'realtime:connected');
    socket.emit('challenge:state', { challengeId: create.id });
    const state = await once(socket, 'challenge:joined');
    socket.close();

    console.log(
      JSON.stringify(
        {
          challengeCreated: Boolean(create.id),
          stateReceived: Boolean(state.id),
          participants: state.participants?.length ?? 0,
          safePayload: !JSON.stringify(state).match(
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

async function postJson(path: string, body: unknown, token?: string) {
  const response = await fetch(`${baseUrl}${path}`, {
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
  return (await response.json()) as Record<string, any>;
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
  });
}

async function cleanup() {
  const users = await prisma.user.findMany({
    where: { username: { startsWith: 'challenge_smoke_' } },
    select: { id: true },
  });
  const userIds = users.map((user) => user.id);
  if (userIds.length > 0) {
    await prisma.challenge.deleteMany({
      where: { createdByUserId: { in: userIds } },
    });
    await prisma.auditLog.deleteMany({
      where: { userId: { in: userIds } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: userIds } },
    });
  }
  await prisma.$disconnect();
}

await main();
