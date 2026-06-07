import { Body, Controller, Get, Inject, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import {
  DailyChallengeAttemptDto,
  DailyChallengeConfigDto,
  DailyChallengeQueryDto,
  MatchmakingJoinDto,
} from './dto/matchmaking.dto.js';
import { MatchmakingService } from './matchmaking.service.js';

@ApiTags('Matchmaking')
@ApiBearerAuth()
@Controller()
export class MatchmakingController {
  constructor(
    @Inject(MatchmakingService)
    private readonly matchmakingService: MatchmakingService,
  ) {}

  @Post('matchmaking/join')
  @Permissions('challenges.join')
  join(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: MatchmakingJoinDto,
  ) {
    return this.matchmakingService.join(user, dto);
  }

  @Post('matchmaking/cancel')
  @Permissions('challenges.join')
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: MatchmakingJoinDto,
  ) {
    return this.matchmakingService.cancel(user, dto);
  }

  @Post('async-challenges')
  @Permissions('challenges.create')
  createAsyncChallenge(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: DailyChallengeConfigDto,
  ) {
    return this.matchmakingService.createAsyncChallenge(user, dto);
  }

  @Get('daily-challenges')
  @Permissions('challenges.read.self')
  getDaily(@Query() query: DailyChallengeQueryDto) {
    return this.matchmakingService.getDaily(query);
  }

  @Post('daily-challenges/attempts')
  @Permissions('challenges.create')
  startDailyAttempt(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: DailyChallengeAttemptDto,
  ) {
    return this.matchmakingService.startDailyAttempt(user, dto);
  }
}
