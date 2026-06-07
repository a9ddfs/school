import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, UserStatus, prisma } from '@question-bank/database';
import type { AuthenticatedUser } from '../../auth/types/auth.types.js';
import { parsePagination, writeAdminAudit } from '../admin-common.js';
import type {
  AdminUsersQueryDto,
  UpdateUserStatusDto,
} from './dto/users-admin.dto.js';

@Injectable()
export class UsersAdminService {
  async list(query: AdminUsersQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const where: Prisma.UserWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { username: { contains: query.search, mode: 'insensitive' } },
              { displayName: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: userListSelect,
      }),
    ]);
    return { page, limit, total, items: users.map(safeUser) };
  }

  async get(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: userDetailSelect,
    });
    if (!user) {
      throw new NotFoundException('User was not found');
    }
    return safeUser(user);
  }

  async updateStatus(
    actor: AuthenticatedUser,
    id: string,
    dto: UpdateUserStatusDto,
  ) {
    if (actor.id === id && dto.status !== UserStatus.ACTIVE) {
      throw new BadRequestException('You cannot disable your own account');
    }
    const existing = await prisma.user.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!existing) {
      throw new NotFoundException('User was not found');
    }
    const updated = await prisma.user.update({
      where: { id },
      data: { status: dto.status },
      select: userDetailSelect,
    });
    if (dto.status !== UserStatus.ACTIVE) {
      await prisma.userSession.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date(), revocationReason: 'ADMIN_REVOKED' },
      });
    }
    await writeAdminAudit({
      actorUserId: actor.id,
      action: 'user.status.updated',
      entityType: 'user',
      entityId: id,
      metadata: {
        previousStatus: existing.status,
        status: dto.status,
      },
    });
    return safeUser(updated);
  }
}

const userListSelect = {
  id: true,
  username: true,
  displayName: true,
  status: true,
  lastLoginAt: true,
  createdAt: true,
  roles: {
    select: {
      role: {
        select: {
          slug: true,
          name: true,
        },
      },
    },
  },
} satisfies Prisma.UserSelect;

const userDetailSelect = {
  ...userListSelect,
  sessions: {
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: {
      id: true,
      createdAt: true,
      expiresAt: true,
      revokedAt: true,
      revocationReason: true,
    },
  },
} satisfies Prisma.UserSelect;

function safeUser(user: {
  id: string;
  username: string;
  displayName: string;
  status: UserStatus;
  lastLoginAt: Date | null;
  createdAt: Date;
  roles: Array<{ role: { slug: string; name: string } }>;
  sessions?: Array<{
    id: string;
    createdAt: Date;
    expiresAt: Date;
    revokedAt: Date | null;
    revocationReason: string | null;
  }>;
}) {
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    status: user.status,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    roles: user.roles.map((item) => item.role),
    sessions: user.sessions,
  };
}
