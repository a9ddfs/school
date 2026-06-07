import { Module } from '@nestjs/common';
import { GamificationModule } from '../gamification/gamification.module.js';
import { ProgressModule } from '../progress/progress.module.js';
import { ExamsController } from './exams.controller.js';
import { ExamsService } from './exams.service.js';

@Module({
  imports: [ProgressModule, GamificationModule],
  controllers: [ExamsController],
  providers: [ExamsService],
  exports: [ExamsService],
})
export class ExamsModule {}
