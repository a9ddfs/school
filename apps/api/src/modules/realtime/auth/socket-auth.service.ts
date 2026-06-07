import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { prisma } from '@question-bank/database';
import {
  AuthenticatedSocket,
  AuthenticatedSocketUser,
} from '../types/authenticated-socket.types.js';
import { JwtAccessPayload } from '../../auth/types/auth.types.js';

@Injectable()
export class SocketAuthService {
  private readonly logger = new Logger(SocketAuthService.name);

  constructor(
    @Inject(JwtService) private readonly jwtService: JwtService,
    @Inject(ConfigService) private readonly configService: ConfigService,
  ) {}

  async authenticateHandshake(
    socket: AuthenticatedSocket,
  ): Promise<AuthenticatedSocketUser> {
    const token = this.extractAccessToken(socket);
    if (!token) {
      this.logAuthFailure('missing token');
      throw new Error('Unauthorized realtime connection');
    }

    const authUser = await this.verifyTokenAndSession(token, 'connection');
    socket.data.authUser = authUser;
    return authUser;
  }

  async validateAuthenticatedSocket(socket: AuthenticatedSocket) {
    const token = this.extractAccessToken(socket);
    if (!token) {
      this.logAuthFailure('missing token during event');
      throw new Error('Unauthorized realtime event');
    }

    const authUser = await this.verifyTokenAndSession(token, 'event');
    socket.data.authUser = authUser;
    return authUser;
  }

  extractAccessToken(socket: AuthenticatedSocket) {
    const handshakeAuth = socket.handshake.auth as Record<string, unknown>;
    const authToken = handshakeAuth.accessToken;
    if (typeof authToken === 'string' && authToken.trim().length > 0) {
      return authToken.trim();
    }

    const authorization = socket.handshake.headers.authorization;
    if (typeof authorization === 'string') {
      const [scheme, token] = authorization.split(' ');
      if (scheme === 'Bearer' && token) {
        return token;
      }
    }

    return undefined;
  }

  private async verifyTokenAndSession(
    token: string,
    source: 'connection' | 'event',
  ) {
    try {
      const payload = await this.jwtService.verifyAsync<JwtAccessPayload>(
        token,
        {
          secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        },
      );

      if (!payload.sub || !payload.sid || payload.type !== 'access') {
        this.logAuthFailure(`invalid payload during ${source}`);
        throw new Error('Unauthorized realtime connection');
      }

      const [user, session] = await Promise.all([
        prisma.user.findUnique({
          where: { id: payload.sub },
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
        }),
        prisma.userSession.findUnique({ where: { id: payload.sid } }),
      ]);

      if (
        !user ||
        user.status !== 'ACTIVE' ||
        !session ||
        session.userId !== user.id ||
        session.revokedAt ||
        session.expiresAt <= new Date()
      ) {
        this.logAuthFailure(`invalid session during ${source}`);
        throw new Error('Unauthorized realtime connection');
      }

      return {
        userId: user.id,
        sessionId: session.id,
        username: user.username,
        displayName: user.displayName,
        roles: user.roles.map((userRole) => userRole.role.slug),
        permissions: [
          ...new Set(
            user.roles.flatMap((userRole) =>
              userRole.role.permissions.map(
                (rolePermission) => rolePermission.permission.code,
              ),
            ),
          ),
        ],
      };
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('Unauthorized')) {
        throw error;
      }

      this.logAuthFailure(`token verification failed during ${source}`);
      throw new Error('Unauthorized realtime connection');
    }
  }

  private logAuthFailure(reason: string) {
    this.logger.warn(
      `Realtime authentication failed: ${reason}; timestamp=${new Date().toISOString()}`,
    );
  }
}
