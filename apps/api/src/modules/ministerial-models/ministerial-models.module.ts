import { Module } from '@nestjs/common';
import { ExamsModule } from '../exams/exams.module.js';
import { MinisterialModelsAdminController } from './ministerial-models-admin.controller.js';
import { MinisterialModelsController } from './ministerial-models.controller.js';
import { MinisterialModelsService } from './ministerial-models.service.js';

@Module({
  imports: [ExamsModule],
  controllers: [MinisterialModelsController, MinisterialModelsAdminController],
  providers: [MinisterialModelsService],
  exports: [MinisterialModelsService],
})
export class MinisterialModelsModule {}
