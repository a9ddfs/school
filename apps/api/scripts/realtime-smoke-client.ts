import { io } from 'socket.io-client';
import { createSmokeAuthSession } from './helpers/create-smoke-auth-session.js';

const serverUrl = 'http://localhost:4000/challenges';
const requestId = `smoke-${Date.now()}`;
const timeoutMs = 10000;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function once<TPayload>(socket: ReturnType<typeof io>, eventName: string) {
  return new Promise<TPayload>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error(`${eventName} timed out.`)),
      timeoutMs,
    );
    socket.once(eventName, (payload: TPayload) => {
      clearTimeout(timeout);
      resolve(payload);
    });
    socket.once('connect_error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    socket.once('realtime:error', (payload: { code?: string }) => {
      clearTimeout(timeout);
      reject(new Error(`Realtime error: ${payload.code ?? 'unknown'}`));
    });
  });
}

const authSession = await createSmokeAuthSession();
const socket = io(serverUrl, {
  path: '/socket.io',
  transports: ['websocket'],
  timeout: timeoutMs,
  reconnection: false,
  auth: {
    accessToken: authSession.accessToken,
  },
});

try {
  const connected = await once<{
    socketId?: string;
    namespace?: string;
    timestamp?: string;
  }>(socket, 'realtime:connected');

  if (
    !connected.socketId ||
    connected.namespace !== '/challenges' ||
    !connected.timestamp
  ) {
    fail('Invalid realtime:connected payload.');
  }

  socket.emit('health:ping', {
    requestId,
    sentAt: new Date().toISOString(),
  });
  const pong = await once<{
    socketId?: string;
    requestId?: string;
    receivedAt?: string;
    respondedAt?: string;
  }>(socket, 'health:pong');
  if (
    !pong.socketId ||
    pong.requestId !== requestId ||
    !pong.receivedAt ||
    !pong.respondedAt
  ) {
    fail('Invalid health:pong payload.');
  }

  socket.emit('auth:whoami');
  const identity = await once<{ username?: string; permissions?: string[] }>(
    socket,
    'auth:identity',
  );
  if (
    identity.username !== authSession.username ||
    !identity.permissions?.includes('challenges.join')
  ) {
    fail('Invalid auth:identity payload.');
  }

  console.log('Realtime smoke client succeeded.');
} catch (error) {
  fail(error instanceof Error ? error.message : 'Realtime smoke client failed.');
} finally {
  socket.close();
  await authSession.logout();
  await authSession.cleanup();
}
