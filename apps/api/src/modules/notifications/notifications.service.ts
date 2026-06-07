import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  NotificationStatus,
  NotificationType,
  Prisma,
  prisma,
} from '@question-bank/database';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import type { NotificationsQueryDto } from './dto/notifications-query.dto.js';

interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  metadata?: Prisma.InputJsonObject;
}

@Injectable()
export class NotificationsService {
  async list(user: AuthenticatedUser, query: NotificationsQueryDto) {
    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? 20);
    if (
      !Number.isInteger(page) ||
      !Number.isInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      throw new BadRequestException('Invalid pagination query');
    }
    const where = {
      userId: user.id,
      ...(query.status ? { status: query.status } : {}),
    };
    const [total, unreadCount, items] = await Promise.all([
      prisma.notification.count({ where }),
      prisma.notification.count({
        where: { userId: user.id, status: NotificationStatus.UNREAD },
      }),
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: notificationSelect,
      }),
    ]);
    return { page, limit, total, unreadCount, items };
  }

  async markRead(user: AuthenticatedUser, id: string) {
    const notification = await prisma.notification.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });
    if (!notification || notification.userId !== user.id) {
      throw new NotFoundException('Notification was not found');
    }
    return prisma.notification.update({
      where: { id },
      data: { status: NotificationStatus.READ, readAt: new Date() },
      select: notificationSelect,
    });
  }

  async markAllRead(user: AuthenticatedUser) {
    const result = await prisma.notification.updateMany({
      where: { userId: user.id, status: NotificationStatus.UNREAD },
      data: { status: NotificationStatus.READ, readAt: new Date() },
    });
    return { updated: result.count };
  }

  async create(input: CreateNotificationInput) {
    return prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type,
        title: input.title,
        body: input.body,
        metadata: input.metadata ?? {},
      },
      select: notificationSelect,
    });
  }
}

const notificationSelect = {
  id: true,
  type: true,
  title: true,
  body: true,
  metadata: true,
  status: true,
  readAt: true,
  createdAt: true,
  updatedAt: true,
} as const;
