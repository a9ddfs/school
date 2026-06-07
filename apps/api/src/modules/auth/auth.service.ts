import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import crypto from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { prisma, Prisma } from '@question-bank/database';
import { Request } from 'express';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { PasswordService } from './security/password.service.js';
import { TokenService } from './security/token.service.js';
import {
  AuthenticatedUser,
  JwtAccessPayload,
  RequestFingerprint,
} from './types/auth.types.js';
import { AuthAuditService } from './auth-audit.service.js';
import { AuthRateLimitService } from './auth-rate-limit.service.js';

interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    username: string;
    displayName: string;
    roles: string[];
    permissions: string[];
  };
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(PasswordService)
    private readonly passwordService: PasswordService,
    @Inject(TokenService)
    private readonly tokenService: TokenService,
    @Inject(JwtService)
    private readonly jwtService: JwtService,
    @Inject(ConfigService)
    private readonly configService: ConfigService,
    @Inject(AuthAuditService)
    private readonly auditService: AuthAuditService,
    @Inject(AuthRateLimitService)
    private readonly rateLimitService: AuthRateLimitService,
  ) {}

  async register(dto: RegisterDto, request: Request): Promise<AuthResult> {
    const fingerprint = this.fingerprint(request);
    await this.rateLimitService.checkRegister(fingerprint.ipHash ?? 'unknown');

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username: dto.username },
          ...(dto.email ? [{ email: dto.email }] : []),
        ],
      },
    });

    if (existingUser) {
      throw new ConflictException('Account already exists');
    }

    const passwordHash = await this.passwordService.hashPassword(dto.password);
    const studentRole = await prisma.role.findUniqueOrThrow({
      where: { slug: 'student' },
      include: {
        permissions: { include: { permission: true } },
      },
    });

    const user = await prisma.user.create({
      data: {
        username: dto.username,
        email: dto.email,
        displayName: dto.displayName,
        passwordHash,
        roles: {
          create: {
            roleId: studentRole.id,
          },
        },
      },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    const result = await this.createSession(user.id, fingerprint);
    await this.auditService.log({
      userId: user.id,
      event: 'auth.register.success',
      ipHash: fingerprint.ipHash,
      userAgentHash: fingerprint.userAgentHash,
    });

    return {
      ...result,
      user: this.serializeUser(user),
    };
  }

  async login(dto: LoginDto, request: Request): Promise<AuthResult> {
    const fingerprint = this.fingerprint(request);
    await this.rateLimitService.checkLogin(
      dto.identifier,
      fingerprint.ipHash ?? 'unknown',
    );

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username: dto.identifier }, { email: dto.identifier }],
      },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    if (
      !user ||
      user.status !== 'ACTIVE' ||
      !(await this.passwordService.verifyPassword(
        user.passwordHash,
        dto.password,
      ))
    ) {
      await this.auditService.log({
        event: 'auth.login.failed',
        severity: 'WARNING',
        ipHash: fingerprint.ipHash,
        userAgentHash: fingerprint.userAgentHash,
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
    const result = await this.createSession(user.id, fingerprint);
    await this.auditService.log({
      userId: user.id,
      event: 'auth.login.success',
      ipHash: fingerprint.ipHash,
      userAgentHash: fingerprint.userAgentHash,
    });

    return {
      ...result,
      user: this.serializeUser(user),
    };
  }

  async refresh(refreshToken: string | undefined, request: Request) {
    if (!refreshToken) {
      throw new UnauthorizedException('Unauthorized');
    }

    const fingerprint = this.fingerprint(request);
    const refreshTokenHash = this.tokenService.hashRefreshToken(refreshToken);
    const session = await prisma.userSession.findUnique({
      where: { refreshTokenHash },
      include: {
        user: {
          include: {
            roles: {
              include: {
                role: {
                  include: {
                    permissions: { include: { permission: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!session) {
      throw new UnauthorizedException('Unauthorized');
    }

    if (session.revokedAt || session.expiresAt <= new Date()) {
      if (session.revocationReason === 'ROTATED') {
        await this.revokeSessionFamily(session.familyId, 'REUSE_DETECTED');
        await this.auditService.log({
          userId: session.userId,
          event: 'auth.refresh.reuse_detected',
          severity: 'CRITICAL',
          ipHash: fingerprint.ipHash,
          userAgentHash: fingerprint.userAgentHash,
        });
      }

      throw new UnauthorizedException('Unauthorized');
    }

    if (session.user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Unauthorized');
    }

    const replacement = await this.createSession(session.userId, fingerprint, {
      familyId: session.familyId,
    });

    await prisma.userSession.update({
      where: { id: session.id },
      data: {
        revokedAt: new Date(),
        revocationReason: 'ROTATED',
        replacedBySessionId: replacement.sessionId,
      },
    });
    await this.auditService.log({
      userId: session.userId,
      event: 'auth.refresh.success',
      ipHash: fingerprint.ipHash,
      userAgentHash: fingerprint.userAgentHash,
    });

    return {
      accessToken: replacement.accessToken,
      refreshToken: replacement.refreshToken,
      user: this.serializeUser(session.user),
    };
  }

  async logout(user: AuthenticatedUser) {
    await prisma.userSession.updateMany({
      where: { id: user.sessionId, userId: user.id, revokedAt: null },
      data: { revokedAt: new Date(), revocationReason: 'LOGOUT' },
    });
    await this.auditService.log({
      userId: user.id,
      event: 'auth.logout',
    });
  }

  async logoutAll(user: AuthenticatedUser) {
    await prisma.userSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date(), revocationReason: 'LOGOUT_ALL' },
    });
    await this.auditService.log({
      userId: user.id,
      event: 'auth.logout_all',
    });
  }

  me(user: AuthenticatedUser) {
    return { user };
  }

  async sessions(user: AuthenticatedUser) {
    const sessions = await prisma.userSession.findMany({
      where: { userId: user.id, revokedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        createdAt: true,
        expiresAt: true,
        revokedAt: true,
        revocationReason: true,
      },
    });

    return { sessions };
  }

  async revokeSession(user: AuthenticatedUser, sessionId: string) {
    const result = await prisma.userSession.updateMany({
      where: { id: sessionId, userId: user.id, revokedAt: null },
      data: { revokedAt: new Date(), revocationReason: 'LOGOUT' },
    });

    if (result.count === 0) {
      throw new UnauthorizedException('Unauthorized');
    }

    await this.auditService.log({
      userId: user.id,
      event: 'auth.session.revoked',
    });
  }

  private async createSession(
    userId: string,
    fingerprint: RequestFingerprint,
    options?: { familyId?: string },
  ) {
    const refreshToken = this.tokenService.generateRefreshToken();
    const refreshTokenHash = this.tokenService.hashRefreshToken(refreshToken);
    const expiresAt = new Date(
      Date.now() +
        this.configService.getOrThrow<number>('REFRESH_TOKEN_EXPIRES_IN_DAYS') *
          24 *
          60 *
          60 *
          1000,
    );
    const session = await prisma.userSession.create({
      data: {
        userId,
        familyId: options?.familyId ?? cryptoRandomId(),
        refreshTokenHash,
        expiresAt,
        ipHash: fingerprint.ipHash,
        userAgentHash: fingerprint.userAgentHash,
      },
    });
    const payload: JwtAccessPayload = {
      sub: userId,
      sid: session.id,
      type: 'access',
    };
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.configService.getOrThrow('ACCESS_TOKEN_EXPIRES_IN'),
    });

    return {
      sessionId: session.id,
      accessToken,
      refreshToken,
    };
  }

  private async revokeSessionFamily(
    familyId: string,
    reason: 'REUSE_DETECTED' | 'EXPIRED',
  ) {
    await prisma.userSession.updateMany({
      where: { familyId, revokedAt: null },
      data: {
        revokedAt: new Date(),
        revocationReason: reason,
      },
    });
  }

  private serializeUser(
    user: Prisma.UserGetPayload<{
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } };
              };
            };
          };
        };
      };
    }>,
  ) {
    const roles = user.roles.map((userRole) => userRole.role.slug);
    const permissions = [
      ...new Set(
        user.roles.flatMap((userRole) =>
          userRole.role.permissions.map(
            (rolePermission) => rolePermission.permission.code,
          ),
        ),
      ),
    ];

    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      roles,
      permissions,
    };
  }

  private fingerprint(request: Request): RequestFingerprint {
    const rawIp =
      request.ip ||
      request.socket.remoteAddress ||
      request.headers['x-forwarded-for']?.toString() ||
      'unknown';
    const rawUserAgent = request.headers['user-agent']?.toString() ?? 'unknown';

    return {
      ipHash: this.tokenService.hashSecurityValue(rawIp),
      userAgentHash: this.tokenService.hashSecurityValue(rawUserAgent),
    };
  }
}

function cryptoRandomId() {
  return crypto.randomUUID();
}
