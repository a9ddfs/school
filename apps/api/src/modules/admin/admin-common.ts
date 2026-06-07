import { BadRequestException } from '@nestjs/common';
import { Prisma, prisma } from '@question-bank/database';

export const cuidPattern = /^c[a-z0-9]{20,}$/i;

export function parsePagination(pageValue?: number, limitValue?: number) {
  const page = Number(pageValue ?? 1);
  const limit = Number(limitValue ?? 20);
  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 100
  ) {
    throw new BadRequestException('Invalid pagination query');
  }
  return { page, limit, skip: (page - 1) * limit };
}

export function parseQuestionId(value: string) {
  if (!/^\d+$/.test(value)) {
    throw new BadRequestException('Question id must be numeric');
  }
  return BigInt(value);
}

export async function writeAdminAudit(input: {
  actorUserId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Prisma.InputJsonObject;
}) {
  await prisma.catalogAuditLog.create({
    data: {
      actorUserId: input.actorUserId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: input.metadata ?? {},
    },
  });
}
