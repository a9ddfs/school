import { Injectable } from '@nestjs/common';
import { prisma } from '@question-bank/database';
import { AuditSeverity } from '@question-bank/database';

interface AuditInput {
  userId?: string;
  event: string;
  severity?: AuditSeverity;
  ipHash?: string;
  userAgentHash?: string;
  metadata?: Record<string, string | number | boolean>;
}

@Injectable()
export class AuthAuditService {
  async log(input: AuditInput) {
    await prisma.auditLog.create({
      data: {
        userId: input.userId,
        event: input.event,
        severity: input.severity ?? AuditSeverity.INFO,
        ipHash: input.ipHash,
        userAgentHash: input.userAgentHash,
        metadata: input.metadata ?? {},
      },
    });
  }
}
