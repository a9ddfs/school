import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createRedisClient,
  REDIS_CLIENT,
  RedisService,
} from './redis.service.js';

@Global()
@Module({
  providers: [
    {
      provide: REDIS_CLIENT,
      inject: [ConfigService],
      useFactory: createRedisClient,
    },
    RedisService,
  ],
  exports: [RedisService],
})
export class RedisModule {}
