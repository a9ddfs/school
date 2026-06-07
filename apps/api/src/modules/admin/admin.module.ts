import { Module } from '@nestjs/common';
import { AuditAdminModule } from './audit-admin/audit-admin.module.js';
import { CatalogAdminModule } from './catalog-admin/catalog-admin.module.js';
import { QuestionsAdminModule } from './questions-admin/questions-admin.module.js';
import { UsersAdminModule } from './users-admin/users-admin.module.js';

@Module({
  imports: [
    CatalogAdminModule,
    QuestionsAdminModule,
    UsersAdminModule,
    AuditAdminModule,
  ],
})
export class AdminModule {}
