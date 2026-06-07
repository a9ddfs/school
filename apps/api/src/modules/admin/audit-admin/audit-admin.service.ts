import { Injectable } from '@nestjs/common';
import { Prisma, prisma } from '@question-bank/database';
import { parsePagination } from '../admin-common.js';
import type { AdminAuditQueryDto } from './dto/audit-admin.dto.js';

@Injectable()
export class AuditAdminService {
  async list(query: AdminAuditQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, query.limit);
    const where: Prisma.CatalogAuditLogWhereInput = {
      ...(query.action ? { action: query.action } : {}),
      ...(query.entityType ? { entityType: query.entityType } : {}),
    };
    const [total, items] = await Promise.all([
      prisma.catalogAuditLog.count({ where }),
      prisma.catalogAuditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          action: true,
          entityType: true,
          entityId: true,
          metadata: true,
          createdAt: true,
          actor: {
            select: {
              id: true,
              username: true,
              displayName: true,
            },
          },
        },
      }),
    ]);
    return { page, limit, total, items };
  }
}
