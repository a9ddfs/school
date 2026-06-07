import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service.js';
import { RedisService } from '../redis/redis.service.js';
import { RealtimeService } from '../realtime/realtime.service.js';

type ServiceStatus = 'up' | 'down';

@Injectable()
export class HealthService {
  constructor(
    @Inject(ConfigService)
    private readonly configService: ConfigService,
    @Inject(DatabaseService)
    private readonly databaseService: DatabaseService,
    @Inject(RedisService)
    private readonly redisService: RedisService,
    @Inject(RealtimeService)
    private readonly realtimeService: RealtimeService,
  ) {}

  async getHealth() {
    const [databaseStatus, redisResponse] = await Promise.all([
      this.databaseService.ping(),
      this.getRedisPingSafely(),
    ]);
    const redisStatus: ServiceStatus = redisResponse === 'PONG' ? 'up' : 'down';
    const realtimeStatus = this.realtimeService.getStatus();
    const status =
      databaseStatus === 'up' &&
      redisStatus === 'up' &&
      realtimeStatus.status === 'up'
        ? 'ok'
        : 'degraded';

    if (this.isProduction()) {
      return {
        status,
        timestamp: new Date().toISOString(),
      };
    }

    return {
      status,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      environment: this.configService.get<string>('NODE_ENV', 'development'),
      services: {
        api: { status: 'up' },
        database: { status: databaseStatus },
        redis: { status: redisStatus },
        realtime: { status: realtimeStatus.status },
      },
    };
  }

  async getDatabaseHealth() {
    const status = await this.databaseService.ping();
    if (this.isProduction()) {
      return { status };
    }

    const statistics =
      status === 'up' ? await this.databaseService.getStatistics() : undefined;

    return {
      status,
      ...(statistics ? { statistics } : {}),
    };
  }

  async getRedisHealth() {
    const response = await this.getRedisPingSafely();
    const status: ServiceStatus = response === 'PONG' ? 'up' : 'down';
    if (this.isProduction()) {
      return { status };
    }

    return {
      status,
      response,
    };
  }

  getRealtimeHealth() {
    const status = this.realtimeService.getStatus();
    if (this.isProduction()) {
      return {
        status: status.status,
        connectedSockets: status.connectedSockets,
      };
    }

    return status;
  }

  private async getRedisPingSafely(): Promise<string> {
    try {
      return await this.redisService.ping();
    } catch {
      return 'unavailable';
    }
  }

  private isProduction() {
    return this.configService.get<string>('NODE_ENV') === 'production';
  }
}
