import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';

type SameSite = 'lax' | 'strict' | 'none';

@Injectable()
export class AuthCookieService {
  constructor(
    @Inject(ConfigService) private readonly configService: ConfigService,
  ) {}

  setRefreshCookie(response: Response, refreshToken: string) {
    response.cookie(
      this.configService.getOrThrow<string>('REFRESH_TOKEN_COOKIE_NAME'),
      refreshToken,
      this.refreshCookieOptions(),
    );
  }

  clearRefreshCookie(response: Response) {
    response.clearCookie(
      this.configService.getOrThrow<string>('REFRESH_TOKEN_COOKIE_NAME'),
      this.refreshCookieOptions(),
    );
  }

  private refreshCookieOptions() {
    const domain = this.configService.get<string | undefined>('COOKIE_DOMAIN');
    const maxAge =
      this.configService.getOrThrow<number>('REFRESH_TOKEN_EXPIRES_IN_DAYS') *
      24 *
      60 *
      60 *
      1000;

    return {
      httpOnly: true,
      secure: this.configService.getOrThrow<boolean>('COOKIE_SECURE'),
      sameSite: this.configService.getOrThrow<SameSite>('COOKIE_SAME_SITE'),
      path: '/api/v1/auth',
      maxAge,
      ...(domain ? { domain } : {}),
    };
  }
}
