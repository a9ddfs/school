import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import { LeaderboardQueryDto } from './dto/leaderboard-query.dto.js';
import { GamificationService } from './gamification.service.js';

@ApiTags('Gamification')
@ApiBearerAuth()
@Controller('gamification')
export class GamificationController {
  constructor(
    @Inject(GamificationService)
    private readonly gamificationService: GamificationService,
  ) {}

  @Get('me')
  @Permissions('gamification.read.self')
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.gamificationService.getMe(user);
  }

  @Get('leaderboards')
  @Permissions('leaderboards.read')
  getLeaderboard(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: LeaderboardQueryDto,
  ) {
    return this.gamificationService.getLeaderboard(user, query);
  }

  @Get('achievements')
  @Permissions('achievements.read.self')
  getAchievements(@CurrentUser() user: AuthenticatedUser) {
    return this.gamificationService.getAchievements(user);
  }
}
