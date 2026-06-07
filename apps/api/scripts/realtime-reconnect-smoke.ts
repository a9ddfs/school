import { io, Socket } from 'socket.io-client';
import { createSmokeAuthSession } from './helpers/create-smoke-auth-session.js';

const serverUrl = 'http://localhost:4000/challenges';
const timeoutMs = 10000;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function once<TPayload>(socket: Socket, eventName: string) {
  return new Promise<TPayload>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error(`${eventName} timed out.`)),
      timeoutMs,
    );
    socket.once(eventName, (payload: TPayload) => {
      clearTimeout(timeout);
      resolve(payload);
    });
  });
}

async function connectAndPing(accessToken: string, label: string) {
  const requestId = `${label}-${Date.now()}`;
  const socket: Socket = io(serverUrl, {
    path: '/socket.io',
    transports: ['websocket'],
    timeout: timeoutMs,
    reconnection: false,
    auth: { accessToken },
  });

  try {
    await once(socket, 'realtime:connected');
    socket.emit('health:ping', {
      requestId,
      sentAt: new Date().toISOString(),
    });
    const pong = await once<{ requestId?: string }>(socket, 'health:pong');
    if (pong.requestId !== requestId) {
      throw new Error(`${label} requestId mismatch.`);
    }
  } finally {
    socket.close();
  }
}

const authSession = await createSmokeAuthSession();

try {
  await connectAndPing(authSession.accessToken, 'first');
  await connectAndPing(authSession.accessToken, 'second');
  console.log('Realtime reconnect smoke succeeded.');
} catch (error) {
  fail(
    error instanceof Error ? error.message : 'Realtime reconnect smoke failed.',
  );
} finally {
  await authSession.logout();
  await authSession.cleanup();
}
