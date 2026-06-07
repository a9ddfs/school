import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service.js';
import { RedisService } from '../redis/redis.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';
import { HealthService } from './health.service.js';

describe('HealthService', () => {
  const databaseService = {
    ping: jest.fn(),
    getStatistics: jest.fn(),
  };
  const redisService = {
    ping: jest.fn(),
  };
  const realtimeService = {
    getStatus: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    databaseService.ping.mockResolvedValue('up');
    databaseService.getStatistics.mockResolvedValue({
      questions: 18291,
      subjects: 5,
      questionOptions: 35921,
      readyQuestions: 15675,
      manualReviewQuestions: 2616,
    });
    redisService.ping.mockResolvedValue('PONG');
    realtimeService.getStatus.mockReturnValue({
      status: 'up',
      namespace: '/challenges',
      adapter: 'redis-streams',
      authentication: 'required',
      connectedSockets: 0,
      redis: 'up',
    });
  });

  function createService(nodeEnv: string) {
    const configService = {
      get: jest.fn((key: string, fallback?: string) =>
        key === 'NODE_ENV' ? nodeEnv : fallback,
      ),
    } as unknown as ConfigService;

    return new HealthService(
      configService,
      databaseService as unknown as DatabaseService,
      redisService as unknown as RedisService,
      realtimeService as unknown as RealtimeService,
    );
  }

  it('returns minimal public health in production', async () => {
    const service = createService('production');
    const response = await service.getHealth();
    const serialized = JSON.stringify(response);

    expect(response).toEqual({
      status: 'ok',
      timestamp: expect.any(String),
    });
    expect(serialized).not.toContain('environment');
    expect(serialized).not.toContain('uptimeSeconds');
    expect(serialized).not.toContain('DATABASE_URL');
    expect(serialized).not.toContain('REDIS_URL');
    expect(serialized).not.toContain('JWT');
  });

  it('does not expose database statistics in production', async () => {
    const service = createService('production');

    await expect(service.getDatabaseHealth()).resolves.toEqual({
      status: 'up',
    });
  });

  it('does not expose Redis ping responses in production', async () => {
    const service = createService('production');

    await expect(service.getRedisHealth()).resolves.toEqual({
      status: 'up',
    });
  });

  it('does not expose stack traces when Redis health is down in production', async () => {
    redisService.ping.mockRejectedValueOnce(new Error('internal redis detail'));
    const service = createService('production');
    const response = await service.getRedisHealth();
    const serialized = JSON.stringify(response);

    expect(response).toEqual({ status: 'down' });
    expect(serialized).not.toContain('internal redis detail');
    expect(serialized).not.toContain('stack');
  });

  it('returns concise realtime health in production', () => {
    const service = createService('production');

    expect(service.getRealtimeHealth()).toEqual({
      status: 'up',
      connectedSockets: 0,
    });
  });

  it('keeps detailed development health for local diagnostics', async () => {
    const service = createService('development');
    const response = await service.getHealth();

    expect(response).toMatchObject({
      status: 'ok',
      environment: 'development',
      services: {
        database: { status: 'up' },
        redis: { status: 'up' },
        realtime: { status: 'up' },
      },
    });
    expect(response).toHaveProperty('uptimeSeconds');
  });
});
