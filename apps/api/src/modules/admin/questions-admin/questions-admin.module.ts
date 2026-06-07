import { Module } from '@nestjs/common';
import { QuestionsAdminController } from './questions-admin.controller.js';
import { QuestionsAdminService } from './questions-admin.service.js';

@Module({
  controllers: [QuestionsAdminController],
  providers: [QuestionsAdminService],
})
export class QuestionsAdminModule {}
