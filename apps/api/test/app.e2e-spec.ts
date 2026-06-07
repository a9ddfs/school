import { type INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { io, Socket } from 'socket.io-client';
import { prisma } from '@question-bank/database';
import { AppModule } from './../src/app.module.js';
import { configureApp, configureRealtimeAdapter } from './../src/bootstrap.js';
import { RedisStreamsIoAdapter } from './../src/modules/realtime/adapters/redis-streams-io.adapter.js';
import { RedisService } from './../src/modules/redis/redis.service.js';

jest.setTimeout(60000);

interface HealthResponse {
  status: string;
  services: {
    database: { status: string };
    redis: { status: string };
    realtime: { status: string };
  };
}

interface DatabaseHealthResponse {
  status: string;
  statistics: {
    questions: number;
    subjects: number;
    questionOptions: number;
    readyQuestions: number;
    manualReviewQuestions: number;
  };
}

interface ErrorResponse {
  statusCode: number;
  path: string;
  method: string;
  message: string;
}

interface RealtimeHealthResponse {
  status: string;
  namespace: string;
  adapter: string;
  authentication: string;
  connectedSockets: number;
  redis: string;
}

interface RealtimeConnectedResponse {
  socketId: string;
  namespace: string;
  timestamp: string;
}

interface RealtimePongResponse {
  requestId?: string;
  receivedAt: string;
  respondedAt: string;
  socketId: string;
}

interface RealtimeErrorResponse {
  code: string;
  message: string;
}

interface AuthResponse {
  accessToken: string;
  refreshToken?: string;
  user: {
    username: string;
    permissions: string[];
  };
}

interface AuthSessionsResponse {
  sessions: Array<{ id: string }>;
}

interface CatalogListItem {
  id: string;
  slug: string;
  name: string;
}

interface CatalogQuestionsResponse {
  page: number;
  limit: number;
  total: number;
  items: Array<{
    id: string;
    text: string;
    type: string;
    options: Array<Record<string, unknown>>;
    classification: {
      status: string;
      gradeId: string;
      subjectId: string;
    };
    correct_answer?: string;
    correctAnswer?: string;
    explanation?: string;
  }>;
}

interface CatalogSubjectStatisticsResponse {
  totalQuestions: number;
  partiallyClassified: number;
}

interface GamificationMeResponse {
  balance: {
    totalPoints: number;
    level: number;
  };
  recentTransactions: Array<{ id: string; points: number }>;
  achievements: Array<{ code: string; unlockedAt: string }>;
}

interface AchievementListItem {
  code: string;
  unlocked: boolean;
}

interface GamificationLeaderboardResponse {
  period: string;
  items: Array<{ userId: string; rank: number; points: number }>;
  currentStudent: { userId: string; rank: number; points: number } | null;
}

interface SocketAuthFixture {
  username: string;
  accessToken: string;
  refreshCookie: string;
}

describe('Health endpoints (e2e)', () => {
  let app: INestApplication | undefined;
  let socketBaseUrl: string;
  let realtimeAdapter: RedisStreamsIoAdapter | undefined;

  const httpServer = () => {
    if (!app) {
      throw new Error('Test app was not initialized.');
    }

    return app.getHttpServer() as Parameters<typeof request>[0];
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    realtimeAdapter = await configureRealtimeAdapter(app);
    await app.listen(0);
    socketBaseUrl = `${await app.getUrl()}/challenges`;
    await cleanupAuthFixtures();
  });

  beforeEach(async () => {
    await app?.get(RedisService).deleteByPattern('auth:*');
  });

  afterAll(async () => {
    await cleanupAuthFixtures();
    await app?.close();
    await realtimeAdapter?.close();
    await prisma.$disconnect();
  });

  it('GET /api/v1/health returns safe service status', async () => {
    const response = await request(httpServer())
      .get('/api/v1/health')
      .expect(200);
    const body = response.body as HealthResponse;

    expect(body.status).toBe('ok');
    expect(body.services.database.status).toBe('up');
    expect(body.services.redis.status).toBe('up');
    expect(body.services.realtime.status).toBe('up');
    expect(JSON.stringify(body)).not.toContain('DATABASE_URL');
    expect(JSON.stringify(body)).not.toContain('REDIS_URL');
    expect(JSON.stringify(body)).not.toContain('JWT');
  });

  it('GET /api/v1/health/database returns imported database counts', async () => {
    const response = await request(httpServer())
      .get('/api/v1/health/database')
      .expect(200);
    const body = response.body as DatabaseHealthResponse;

    expect(body.status).toBe('up');
    expect(body.statistics.questions).toBe(18291);
    expect(body.statistics.subjects).toBe(5);
    expect(body.statistics.questionOptions).toBe(35921);
    expect(body.statistics.readyQuestions).toBeGreaterThan(0);
    expect(body.statistics.manualReviewQuestions).toBeGreaterThan(0);
    expect(JSON.stringify(body)).not.toContain('DATABASE_URL');
  });

  it('GET /api/v1/health/redis returns PONG', async () => {
    const response = await request(httpServer())
      .get('/api/v1/health/redis')
      .expect(200);

    expect(response.body).toEqual({
      status: 'up',
      response: 'PONG',
    });
  });

  it('GET /api/v1/health/realtime returns Redis Streams adapter status', async () => {
    const response = await request(httpServer())
      .get('/api/v1/health/realtime')
      .expect(200);
    const body = response.body as RealtimeHealthResponse;

    expect(body.status).toBe('up');
    expect(body.namespace).toBe('/challenges');
    expect(body.adapter).toBe('redis-streams');
    expect(body.authentication).toBe('required');
    expect(body.redis).toBe('up');
    expect(body.connectedSockets).toBe(0);
    expect(JSON.stringify(body)).not.toContain('REDIS_URL');
  });

  it('connects to /challenges and responds to health:ping', async () => {
    const fixture = await createSocketAuthFixture();
    const requestId = `e2e-${Date.now()}`;
    const { socket, connectedPayload } = await connectSocket(
      fixture.accessToken,
    );

    expect(connectedPayload.socketId).toBeTruthy();
    expect(connectedPayload.namespace).toBe('/challenges');
    expect(connectedPayload.timestamp).toBeTruthy();

    socket.emit('health:ping', {
      requestId,
      sentAt: new Date().toISOString(),
    });

    const pongPayload = await once<RealtimePongResponse>(socket, 'health:pong');
    expect(pongPayload.requestId).toBe(requestId);
    expect(pongPayload.socketId).toBeTruthy();
    expect(pongPayload.receivedAt).toBeTruthy();
    expect(pongPayload.respondedAt).toBeTruthy();

    await closeSocket(socket);
  });

  it('emits realtime:error for invalid payloads', async () => {
    const fixture = await createSocketAuthFixture();
    const { socket } = await connectSocket(fixture.accessToken);

    socket.emit('health:ping', {
      requestId: 'x'.repeat(101),
    });

    const errorPayload = await once<RealtimeErrorResponse>(
      socket,
      'realtime:error',
    );
    expect(errorPayload).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Invalid realtime payload',
    });

    await closeSocket(socket);
  });

  it('rejects non-allowed Socket.IO origins', async () => {
    const fixture = await createSocketAuthFixture();
    await expect(
      new Promise<void>((resolve, reject) => {
        const socket = io(socketBaseUrl, {
          path: '/socket.io',
          transports: ['websocket'],
          extraHeaders: {
            Origin: 'http://malicious.local',
          },
          timeout: 5000,
          reconnection: false,
          forceNew: true,
          auth: { accessToken: fixture.accessToken },
        });

        socket.on('connect', () => {
          closeSocket(socket).catch(() => undefined);
          reject(
            new Error(
              'Socket unexpectedly connected with a disallowed origin.',
            ),
          );
        });

        socket.on('connect_error', () => {
          closeSocket(socket)
            .then(() => resolve())
            .catch(() => resolve());
        });
      }),
    ).resolves.toBeUndefined();
  });

  it('rejects unauthenticated, invalid-token, and query-token connections', async () => {
    await expect(expectSocketConnectError()).resolves.toBeUndefined();
    await expect(
      expectSocketConnectError({ auth: { accessToken: 'invalid-token' } }),
    ).resolves.toBeUndefined();
    await expect(
      expectSocketConnectError({ query: { token: 'query-token' } }),
    ).resolves.toBeUndefined();
  });

  it('returns safe socket identity', async () => {
    const fixture = await createSocketAuthFixture();
    const { socket } = await connectSocket(fixture.accessToken);

    socket.emit('auth:whoami');
    const identity = await once<{
      userId?: string;
      username?: string;
      displayName?: string;
      roles?: string[];
      permissions?: string[];
      sessionId?: string;
      email?: string;
      phone?: string;
      passwordHash?: string;
      refreshTokenHash?: string;
    }>(socket, 'auth:identity');
    expect(identity.username).toBe(fixture.username);
    expect(identity.roles).toContain('student');
    expect(identity.permissions).toContain('challenges.join');
    expect(identity.sessionId).toBeTruthy();
    expect(identity.email).toBeUndefined();
    expect(identity.phone).toBeUndefined();
    expect(identity.passwordHash).toBeUndefined();
    expect(identity.refreshTokenHash).toBeUndefined();

    await closeSocket(socket);
  });

  it('returns FORBIDDEN when realtime permission is missing', async () => {
    const fixture = await createSocketAuthFixture('e2e_socket_auth_noperm_');
    await prisma.userRole.deleteMany({
      where: { user: { username: { startsWith: fixture.username } } },
    });
    const { socket } = await connectSocket(fixture.accessToken);

    socket.emit('challenge:state', {
      challengeId: 'cmq000000000000000000',
    });
    const errorPayload = await once<RealtimeErrorResponse>(
      socket,
      'realtime:error',
    );
    expect(errorPayload).toEqual({
      code: 'FORBIDDEN',
      message: 'Insufficient realtime permissions',
    });

    await closeSocket(socket);
  });

  it('rejects events and new connections after logout', async () => {
    const fixture = await createSocketAuthFixture();
    const { socket } = await connectSocket(fixture.accessToken);

    await request(httpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${fixture.accessToken}`)
      .set('Cookie', fixture.refreshCookie)
      .expect(201);

    socket.emit('auth:whoami');
    const errorPayload = await once<RealtimeErrorResponse>(
      socket,
      'realtime:error',
    );
    expect(errorPayload.code).toBe('UNAUTHORIZED');

    await closeSocket(socket);
    await expect(
      expectSocketConnectError({ auth: { accessToken: fixture.accessToken } }),
    ).resolves.toBeUndefined();
  });

  it('rejects events after logout-all', async () => {
    const fixture = await createSocketAuthFixture();
    const { socket } = await connectSocket(fixture.accessToken);

    await request(httpServer())
      .post('/api/v1/auth/logout-all')
      .set('Authorization', `Bearer ${fixture.accessToken}`)
      .set('Cookie', fixture.refreshCookie)
      .expect(201);

    socket.emit('health:ping', { requestId: 'after-logout-all' });
    const errorPayload = await once<RealtimeErrorResponse>(
      socket,
      'realtime:error',
    );
    expect(errorPayload.code).toBe('UNAUTHORIZED');

    await closeSocket(socket);
  });

  it('protects catalog endpoints without an access token', async () => {
    await request(httpServer()).get('/api/v1/catalog/grades').expect(401);
  });

  it('allows a student to read catalog grades and subjects', async () => {
    const fixture = await createSocketAuthFixture('e2e_catalog_');
    const gradesResponse = await request(httpServer())
      .get('/api/v1/catalog/grades')
      .set('Authorization', `Bearer ${fixture.accessToken}`)
      .expect(200);
    const grades = gradesResponse.body as CatalogListItem[];
    const thirdSecondary = grades.find(
      (grade) => grade.slug === 'third-secondary',
    );

    expect(grades.map((grade) => grade.name)).toEqual(
      expect.arrayContaining(['الصف التاسع', 'الصف الثالث الثانوي']),
    );
    expect(thirdSecondary).toBeTruthy();

    const subjectsResponse = await request(httpServer())
      .get(`/api/v1/catalog/grades/${thirdSecondary?.id}/subjects`)
      .set('Authorization', `Bearer ${fixture.accessToken}`)
      .expect(200);
    const subjects = subjectsResponse.body as CatalogListItem[];
    expect(subjects).toHaveLength(5);
  });

  it('returns safe units, lessons, statistics, and paginated questions', async () => {
    const fixture = await createSocketAuthFixture('e2e_catalog_');
    const { grade, subject } = await firstCatalogSubject(fixture.accessToken);

    const unitsResponse = await request(httpServer())
      .get(`/api/v1/catalog/subjects/${subject.id}/units`)
      .set('Authorization', `Bearer ${fixture.accessToken}`)
      .expect(200);
    expect(unitsResponse.body).toEqual([]);

    const statisticsResponse = await request(httpServer())
      .get(`/api/v1/catalog/subjects/${subject.id}/statistics`)
      .set('Authorization', `Bearer ${fixture.accessToken}`)
      .expect(200);
    const statistics =
      statisticsResponse.body as CatalogSubjectStatisticsResponse;
    expect(statistics.totalQuestions).toBeGreaterThan(0);
    expect(statistics.partiallyClassified).toBeGreaterThan(0);

    const questionsResponse = await request(httpServer())
      .get('/api/v1/catalog/questions')
      .query({
        gradeId: grade.id,
        subjectId: subject.id,
        page: 1,
        limit: 3,
      })
      .set('Authorization', `Bearer ${fixture.accessToken}`)
      .expect(200);
    const questions = questionsResponse.body as CatalogQuestionsResponse;
    expect(questions.page).toBe(1);
    expect(questions.limit).toBe(3);
    expect(questions.items.length).toBeGreaterThan(0);
    expect(JSON.stringify(questions)).not.toContain('isCorrect');
    expect(JSON.stringify(questions)).not.toContain('is_correct');
    expect(JSON.stringify(questions)).not.toContain('correct_answer');
    expect(JSON.stringify(questions)).not.toContain('correctAnswer');
    expect(JSON.stringify(questions)).not.toContain('explanation');

    await request(httpServer())
      .get('/api/v1/catalog/questions')
      .query({
        gradeId: grade.id,
        subjectId: subject.id,
        limit: 101,
      })
      .set('Authorization', `Bearer ${fixture.accessToken}`)
      .expect(400);
  });

  it('rejects catalog reads when catalog.read permission is missing', async () => {
    const fixture = await createSocketAuthFixture('e2e_catalog_noperm_');
    await prisma.userRole.deleteMany({
      where: { user: { username: { startsWith: fixture.username } } },
    });

    await request(httpServer())
      .get('/api/v1/catalog/grades')
      .set('Authorization', `Bearer ${fixture.accessToken}`)
      .expect(403);
  });

  it('returns the unified safe error response for unknown routes', async () => {
    const response = await request(httpServer())
      .get('/api/v1/missing-route')
      .expect(404);
    const body = response.body as ErrorResponse;

    expect(body.statusCode).toBe(404);
    expect(body.path).toBe('/api/v1/missing-route');
    expect(body.method).toBe('GET');
    expect(body.message).toBe('Cannot GET /api/v1/missing-route');
    expect(JSON.stringify(body)).not.toContain('DATABASE_URL');
  });

  it('registers, reads me, lists sessions, and logs out safely', async () => {
    const username = `e2e_auth_${Date.now()}`;
    const registerResponse = await request(httpServer())
      .post('/api/v1/auth/register')
      .send({
        username,
        password: 'StrongPass123!',
        displayName: 'E2E Student',
        email: `${username}@example.com`,
      })
      .expect(201);
    const registerBody = registerResponse.body as AuthResponse;

    expect(registerBody.accessToken).toBeTruthy();
    expect(registerBody.refreshToken).toBeUndefined();
    expect(JSON.stringify(registerBody)).not.toContain('passwordHash');
    const refreshCookie = getRefreshCookie(registerResponse);
    expect(refreshCookie).toContain('HttpOnly');

    const accessToken = registerBody.accessToken;
    const meResponse = await request(httpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    const meBody = meResponse.body as AuthResponse;
    expect(meBody.user.username).toBe(username);
    expect(meBody.user.permissions).toContain('auth.me.read');

    const sessionsResponse = await request(httpServer())
      .get('/api/v1/auth/sessions')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    const sessionsBody = sessionsResponse.body as AuthSessionsResponse;
    expect(sessionsBody.sessions.length).toBeGreaterThan(0);

    await request(httpServer()).get('/api/v1/auth/me').expect(401);

    await request(httpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(201);
  });

  it('rejects duplicate usernames and invalid login generically', async () => {
    const username = `e2e_auth_duplicate_${Date.now()}`;
    const payload = {
      username,
      password: 'StrongPass123!',
      displayName: 'E2E Student',
    };

    await request(httpServer()).post('/api/v1/auth/register').send(payload);
    await request(httpServer())
      .post('/api/v1/auth/register')
      .send(payload)
      .expect(409);

    const response = await request(httpServer())
      .post('/api/v1/auth/login')
      .send({ identifier: username, password: 'WrongPass123!' })
      .expect(401);
    const body = response.body as ErrorResponse;
    expect(body.message).toBe('Invalid credentials');
  });

  it('rotates refresh tokens and detects reuse', async () => {
    const username = `e2e_auth_refresh_${Date.now()}`;
    const registerResponse = await request(httpServer())
      .post('/api/v1/auth/register')
      .send({
        username,
        password: 'StrongPass123!',
        displayName: 'E2E Refresh Student',
      })
      .expect(201);
    const registerBody = registerResponse.body as AuthResponse;
    expect(registerBody.accessToken).toBeTruthy();
    const oldRefreshCookie = getRefreshCookie(registerResponse);

    const refreshResponse = await request(httpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', oldRefreshCookie)
      .expect(201);
    const refreshBody = refreshResponse.body as AuthResponse;
    expect(refreshBody.accessToken).toBeTruthy();
    expect(refreshBody.refreshToken).toBeUndefined();
    const newRefreshCookie = getRefreshCookie(refreshResponse);
    expect(newRefreshCookie).not.toBe(oldRefreshCookie);

    await request(httpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', oldRefreshCookie)
      .expect(401);
  });

  it('applies login rate limiting without exposing secrets', async () => {
    await app?.get(RedisService).deleteByPattern('auth:*');
    const identifier = `e2e_auth_limit_${Date.now()}`;

    for (let index = 0; index < 5; index += 1) {
      await request(httpServer())
        .post('/api/v1/auth/login')
        .send({ identifier, password: 'WrongPass123!' })
        .expect(401);
    }

    const response = await request(httpServer())
      .post('/api/v1/auth/login')
      .send({ identifier, password: 'WrongPass123!' })
      .expect(429);
    const body = JSON.stringify(response.body);
    expect(body).not.toContain('DATABASE_URL');
    expect(body).not.toContain('REDIS_URL');
    expect(body).not.toContain('SECURITY_HASH_SECRET');
  });

  it('returns safe gamification profile, achievements, and leaderboard', async () => {
    const fixture = await createSocketAuthFixture('e2e_gamification_');
    const { grade } = await firstCatalogSubject(fixture.accessToken);

    await request(httpServer()).get('/api/v1/gamification/me').expect(401);

    const initialResponse = await request(httpServer())
      .get('/api/v1/gamification/me')
      .set('Authorization', `Bearer ${fixture.accessToken}`)
      .expect(200);
    const initial = initialResponse.body as GamificationMeResponse;
    expect(initial.balance.totalPoints).toBeGreaterThanOrEqual(0);
    expect(initial.balance.level).toBeGreaterThan(0);
    expect(Array.isArray(initial.recentTransactions)).toBe(true);

    const achievementsResponse = await request(httpServer())
      .get('/api/v1/gamification/achievements')
      .set('Authorization', `Bearer ${fixture.accessToken}`)
      .expect(200);
    const achievements = achievementsResponse.body as AchievementListItem[];
    expect(achievements.length).toBeGreaterThanOrEqual(7);

    const leaderboardResponse = await request(httpServer())
      .get('/api/v1/gamification/leaderboards')
      .query({ period: 'ALL_TIME', gradeId: grade.id, limit: 10 })
      .set('Authorization', `Bearer ${fixture.accessToken}`)
      .expect(200);
    const leaderboard =
      leaderboardResponse.body as GamificationLeaderboardResponse;
    expect(leaderboard.period).toBe('ALL_TIME');
    expect(Array.isArray(leaderboard.items)).toBe(true);
    expect(JSON.stringify(leaderboard)).not.toContain('passwordHash');
    expect(JSON.stringify(initial)).not.toContain('DATABASE_URL');
    expect(JSON.stringify(achievements)).not.toContain('REDIS_URL');
  });

  async function connectSocket(accessToken: string): Promise<{
    socket: Socket;
    connectedPayload: RealtimeConnectedResponse;
  }> {
    const socket = io(socketBaseUrl, {
      path: '/socket.io',
      transports: ['websocket'],
      timeout: 5000,
      reconnection: false,
      forceNew: true,
      auth: { accessToken },
    });

    const connectedPayload = await new Promise<RealtimeConnectedResponse>(
      (resolve, reject) => {
        const timeout = setTimeout(() => {
          void closeSocket(socket);
          reject(new Error('realtime:connected timed out'));
        }, 5000);

        socket.once(
          'realtime:connected',
          (payload: RealtimeConnectedResponse) => {
            clearTimeout(timeout);
            resolve(payload);
          },
        );

        socket.once('connect_error', (error) => {
          clearTimeout(timeout);
          void closeSocket(socket);
          reject(error);
        });
      },
    );

    return { socket, connectedPayload };
  }

  function expectSocketConnectError(options?: Parameters<typeof io>[1]) {
    return new Promise<void>((resolve, reject) => {
      const socket = io(socketBaseUrl, {
        path: '/socket.io',
        transports: ['websocket'],
        timeout: 5000,
        reconnection: false,
        forceNew: true,
        ...options,
      });
      const timeout = setTimeout(() => {
        void closeSocket(socket);
        reject(new Error('connect_error timed out'));
      }, 5000);

      socket.once('connect', () => {
        clearTimeout(timeout);
        void closeSocket(socket);
        reject(new Error('Socket unexpectedly connected.'));
      });
      socket.once('connect_error', () => {
        clearTimeout(timeout);
        void closeSocket(socket);
        resolve();
      });
    });
  }

  function once<TPayload>(
    socket: Socket,
    eventName: string,
  ): Promise<TPayload> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error(`${eventName} timed out`)),
        5000,
      );
      socket.once(eventName, (payload: TPayload) => {
        clearTimeout(timeout);
        resolve(payload);
      });
    });
  }

  async function closeSocket(socket: Socket) {
    if (!socket.connected) {
      socket.removeAllListeners();
      socket.io.removeAllListeners();
      socket.close();
      return;
    }

    await new Promise<void>((resolve) => {
      const timeout = setTimeout(resolve, 500);
      socket.once('disconnect', () => {
        clearTimeout(timeout);
        resolve();
      });
      socket.disconnect();
    });
    socket.removeAllListeners();
    socket.io.removeAllListeners();
  }

  function getRefreshCookie(response: request.Response) {
    const cookies = response.headers['set-cookie'] as
      | string[]
      | string
      | undefined;
    const cookieList: string[] = Array.isArray(cookies)
      ? cookies
      : cookies
        ? [cookies]
        : [];
    const refreshCookie = cookieList.find((cookie) =>
      cookie.startsWith('qb_refresh='),
    );

    if (!refreshCookie) {
      throw new Error('Refresh cookie was not set.');
    }

    return refreshCookie;
  }

  async function createSocketAuthFixture(
    prefix = 'e2e_socket_auth_',
  ): Promise<SocketAuthFixture> {
    const username = `${prefix}${Date.now()}_${Math.random()
      .toString(16)
      .slice(2)}`;
    const response = await request(httpServer())
      .post('/api/v1/auth/register')
      .send({
        username,
        password: 'StrongPass123!',
        displayName: 'E2E Socket Student',
      })
      .expect(201);
    const body = response.body as AuthResponse;
    return {
      username,
      accessToken: body.accessToken,
      refreshCookie: getRefreshCookie(response),
    };
  }

  async function firstCatalogSubject(accessToken: string) {
    const gradesResponse = await request(httpServer())
      .get('/api/v1/catalog/grades')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    const grades = gradesResponse.body as CatalogListItem[];
    const grade = grades.find((item) => item.slug === 'third-secondary');
    if (!grade) {
      throw new Error('third-secondary grade was not found.');
    }

    const subjectsResponse = await request(httpServer())
      .get(`/api/v1/catalog/grades/${grade.id}/subjects`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    const subjects = subjectsResponse.body as CatalogListItem[];
    const subject = subjects[0];
    if (!subject) {
      throw new Error('Catalog subject was not found.');
    }

    return { grade, subject };
  }

  async function cleanupAuthFixtures() {
    await prisma.userSession.deleteMany({
      where: { user: { username: { startsWith: 'e2e_auth_' } } },
    });
    await prisma.userRole.deleteMany({
      where: { user: { username: { startsWith: 'e2e_auth_' } } },
    });
    await prisma.auditLog.deleteMany({
      where: { user: { username: { startsWith: 'e2e_auth_' } } },
    });
    await prisma.user.deleteMany({
      where: { username: { startsWith: 'e2e_auth_' } },
    });
    await prisma.userSession.deleteMany({
      where: { user: { username: { startsWith: 'e2e_socket_auth_' } } },
    });
    await prisma.userRole.deleteMany({
      where: { user: { username: { startsWith: 'e2e_socket_auth_' } } },
    });
    await prisma.auditLog.deleteMany({
      where: { user: { username: { startsWith: 'e2e_socket_auth_' } } },
    });
    await prisma.user.deleteMany({
      where: { username: { startsWith: 'e2e_socket_auth_' } },
    });
    await prisma.userSession.deleteMany({
      where: { user: { username: { startsWith: 'e2e_catalog_' } } },
    });
    await prisma.userRole.deleteMany({
      where: { user: { username: { startsWith: 'e2e_catalog_' } } },
    });
    await prisma.auditLog.deleteMany({
      where: { user: { username: { startsWith: 'e2e_catalog_' } } },
    });
    await prisma.user.deleteMany({
      where: { username: { startsWith: 'e2e_catalog_' } },
    });
    await prisma.userSession.deleteMany({
      where: { user: { username: { startsWith: 'e2e_gamification_' } } },
    });
    await prisma.userRole.deleteMany({
      where: { user: { username: { startsWith: 'e2e_gamification_' } } },
    });
    await prisma.auditLog.deleteMany({
      where: { user: { username: { startsWith: 'e2e_gamification_' } } },
    });
    await prisma.user.deleteMany({
      where: { username: { startsWith: 'e2e_gamification_' } },
    });
    if (app) {
      await app.get(RedisService).deleteByPattern('auth:*');
    }
  }
});
