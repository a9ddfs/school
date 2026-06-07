import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../../common/decorators/permissions.decorator.js';
import { AuditAdminService } from './audit-admin.service.js';
import { AdminAuditQueryDto } from './dto/audit-admin.dto.js';

@ApiTags('Admin Audit')
@ApiBearerAuth()
@Controller('admin/audit-logs')
export class AuditAdminController {
  constructor(
    @Inject(AuditAdminService)
    private readonly auditAdminService: AuditAdminService,
  ) {}

  @Get()
  @Permissions('audit.read')
  list(@Query() query: AdminAuditQueryDto) {
    return this.auditAdminService.list(query);
  }
}
