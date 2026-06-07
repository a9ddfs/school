import crypto from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TokenService {
  constructor(
    @Inject(ConfigService) private readonly configService: ConfigService,
  ) {}

  generateRefreshToken() {
    return crypto.randomBytes(48).toString('base64url');
  }

  hashRefreshToken(token: string) {
    return this.hmac(token);
  }

  hashSecurityValue(value: string) {
    return this.hmac(value);
  }

  private hmac(value: string) {
    const secret = this.configService.getOrThrow<string>(
      'SECURITY_HASH_SECRET',
    );
    return crypto.createHmac('sha256', secret).update(value).digest('hex');
  }
}
