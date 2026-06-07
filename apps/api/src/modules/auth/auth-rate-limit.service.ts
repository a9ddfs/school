import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../redis/redis.service.js';
import { TokenService } from './security/token.service.js';

@Injectable()
export class AuthRateLimitService {
  constructor(
    @Inject(RedisService)
    private readonly redisService: RedisService,
    @Inject(TokenService)
    private readonly tokenService: TokenService,
    @Inject(ConfigService)
    private readonly configService: ConfigService,
  ) {}

  async checkLogin(identifier: string, ip: string) {
    await Promise.all([
      this.check(
        `auth:login:identifier:${this.tokenService.hashSecurityValue(identifier.toLowerCase())}`,
        this.configService.getOrThrow<number>('AUTH_RATE_LIMIT_LOGIN_MAX'),
        this.configService.getOrThrow<number>(
          'AUTH_RATE_LIMIT_LOGIN_WINDOW_SECONDS',
        ),
      ),
      this.check(
        `auth:login:ip:${this.tokenService.hashSecurityValue(ip)}`,
        this.configService.getOrThrow<number>('AUTH_RATE_LIMIT_LOGIN_MAX'),
        this.configService.getOrThrow<number>(
          'AUTH_RATE_LIMIT_LOGIN_WINDOW_SECONDS',
        ),
      ),
    ]);
  }

  async checkRegister(ip: string) {
    await this.check(
      `auth:register:ip:${this.tokenService.hashSecurityValue(ip)}`,
      this.configService.getOrThrow<number>('AUTH_RATE_LIMIT_REGISTER_MAX'),
      this.configService.getOrThrow<number>(
        'AUTH_RATE_LIMIT_REGISTER_WINDOW_SECONDS',
      ),
    );
  }

  private async check(key: string, max: number, windowSeconds: number) {
    const count = await this.redisService.incrementWithExpiry(
      key,
      windowSeconds,
    );

    if (count > max) {
      throw new HttpException(
        'Too many requests',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }
}
