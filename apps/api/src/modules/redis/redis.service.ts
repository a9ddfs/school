import {
  Inject,
  Injectable,
  Logger,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

@Injectable()
export class RedisService implements OnApplicationShutdown {
  private readonly logger = new Logger(RedisService.name);
  private isClosed = false;

  constructor(
    @Inject(REDIS_CLIENT) private readonly client: Redis,
    @Inject(ConfigService)
    private readonly configService: ConfigService,
  ) {
    this.client.on('connect', () => this.logger.log('Redis connected'));
    this.client.on('close', () => this.logger.warn('Redis connection closed'));
    this.client.on('error', (error: Error) =>
      this.logger.error(`Redis error: ${error.message}`),
    );
  }

  async ping(): Promise<string> {
    return this.client.ping();
  }

  async incrementWithExpiry(key: string, expirySeconds: number) {
    const pipeline = this.client.pipeline();
    pipeline.incr(key);
    pipeline.expire(key, expirySeconds, 'NX');
    const results = await pipeline.exec();
    const count = results?.[0]?.[1];
    return typeof count === 'number' ? count : Number(count ?? 0);
  }

  async deleteByPattern(pattern: string) {
    const keys = await this.client.keys(pattern);
    if (keys.length === 0) {
      return 0;
    }

    return this.client.del(...keys);
  }

  async setJson(key: string, value: unknown, expirySeconds: number) {
    await this.client.set(key, JSON.stringify(value), 'EX', expirySeconds);
  }

  async getJson<TValue>(key: string): Promise<TValue | null> {
    const value = await this.client.get(key);
    if (!value) {
      return null;
    }
    return JSON.parse(value) as TValue;
  }

  async deleteKeys(keys: string[]) {
    if (keys.length === 0) {
      return 0;
    }
    return this.client.del(...keys);
  }

  async setString(key: string, value: string, expirySeconds: number) {
    await this.client.set(key, value, 'EX', expirySeconds);
  }

  async getString(key: string) {
    return this.client.get(key);
  }

  getStatus(): 'up' | 'down' {
    return this.client.status === 'ready' ? 'up' : 'down';
  }

  async onApplicationShutdown() {
    if (this.isClosed || this.client.status === 'end') {
      return;
    }

    this.isClosed = true;

    try {
      await this.client.quit();
    } finally {
      if (this.client.status !== 'close') {
        this.client.disconnect(false);
      }
    }
  }
}

export function createRedisClient(configService: ConfigService): Redis {
  const redisUrl = configService.getOrThrow<string>('REDIS_URL');
  return new Redis(redisUrl, {
    lazyConnect: false,
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
  });
}
