import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ConfigService } from '@nestjs/config';
import { RegisterDto } from '../dto/register.dto.js';
import { AuthCookieService } from './cookie.service.js';
import { PasswordService } from './password.service.js';
import { TokenService } from './token.service.js';

function config(values: Record<string, unknown>) {
  return {
    getOrThrow<T>(key: string) {
      return values[key] as T;
    },
    get<T>(key: string) {
      return values[key] as T;
    },
  } as ConfigService;
}

describe('Auth security helpers', () => {
  it('hashes and verifies passwords with Argon2id without returning the password', async () => {
    const service = new PasswordService();
    const hash = await service.hashPassword('StrongPass123!');

    expect(hash).toContain('argon2id');
    expect(hash).not.toContain('StrongPass123!');
    await expect(service.verifyPassword(hash, 'StrongPass123!')).resolves.toBe(
      true,
    );
  });

  it('generates random refresh tokens and stable secret-backed hashes', () => {
    const service = new TokenService(
      config({ SECURITY_HASH_SECRET: 'development_security_hash_secret' }),
    );
    const first = service.generateRefreshToken();
    const second = service.generateRefreshToken();

    expect(first).not.toBe(second);
    expect(service.hashRefreshToken(first)).toBe(
      service.hashRefreshToken(first),
    );
    expect(service.hashRefreshToken(first)).not.toContain(first);
    expect(service.hashSecurityValue('value')).not.toBe('value');
  });

  it('uses safe refresh cookie options', () => {
    const service = new AuthCookieService(
      config({
        REFRESH_TOKEN_COOKIE_NAME: 'qb_refresh',
        REFRESH_TOKEN_EXPIRES_IN_DAYS: 30,
        COOKIE_SECURE: false,
        COOKIE_SAME_SITE: 'lax',
      }),
    );
    const response = {
      cookie: jest.fn(),
    };

    service.setRefreshCookie(
      response as unknown as Parameters<
        AuthCookieService['setRefreshCookie']
      >[0],
      'token',
    );

    expect(response.cookie).toHaveBeenCalledWith(
      'qb_refresh',
      'token',
      expect.objectContaining({
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/api/v1/auth',
      }),
    );
  });

  it('validates register DTO fields', async () => {
    const valid = plainToInstance(RegisterDto, {
      username: 'student_1',
      password: 'StrongPass123!',
      displayName: 'Student One',
      email: 'student@example.com',
    });
    const invalid = plainToInstance(RegisterDto, {
      username: 'bad user',
      password: 'short',
      displayName: 'S',
      email: 'not-email',
    });

    await expect(validate(valid)).resolves.toHaveLength(0);
    await expect(validate(invalid)).resolves.not.toHaveLength(0);
  });
});
