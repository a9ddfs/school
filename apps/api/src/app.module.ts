import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from '@question-bank/validation';
import { AdminModule } from './modules/admin/admin.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { ChallengesModule } from './modules/challenges/challenges.module.js';
import { DatabaseModule } from './modules/database/database.module.js';
import { ExamsModule } from './modules/exams/exams.module.js';
import { FavoritesModule } from './modules/favorites/favorites.module.js';
import { GamificationModule } from './modules/gamification/gamification.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { MatchmakingModule } from './modules/matchmaking/matchmaking.module.js';
import { MinisterialModelsModule } from './modules/ministerial-models/ministerial-models.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { ProfileModule } from './modules/profile/profile.module.js';
import { ProgressModule } from './modules/progress/progress.module.js';
import { RedisModule } from './modules/redis/redis.module.js';
import { RealtimeModule } from './modules/realtime/realtime.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
      validate: validateEnv,
    }),
    DatabaseModule,
    RedisModule,
    RealtimeModule,
    AuthModule,
    AdminModule,
    CatalogModule,
    MatchmakingModule,
    ChallengesModule,
    ProfileModule,
    FavoritesModule,
    ProgressModule,
    GamificationModule,
    NotificationsModule,
    ExamsModule,
    MinisterialModelsModule,
    HealthModule,
  ],
})
export class AppModule {}
