import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import {
  ChallengeHistoryQueryDto,
  CreateChallengeDto,
  InviteChallengeDto,
} from './dto/challenges.dto.js';
import { ChallengesService } from './challenges.service.js';

@ApiTags('Challenges')
@ApiBearerAuth()
@Controller('challenges')
export class ChallengesController {
  constructor(
    @Inject(ChallengesService)
    private readonly challengesService: ChallengesService,
  ) {}

  @Post()
  @Permissions('challenges.create')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateChallengeDto,
  ) {
    return this.challengesService.create(user, dto);
  }

  @Get('history')
  @Permissions('challenges.read.self')
  history(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ChallengeHistoryQueryDto,
  ) {
    return this.challengesService.history(user, query);
  }

  @Get(':challengeId')
  @Permissions('challenges.read.self')
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('challengeId') challengeId: string,
  ) {
    return this.challengesService.get(user, challengeId);
  }

  @Post(':challengeId/invite')
  @Permissions('challenges.invite')
  invite(
    @CurrentUser() user: AuthenticatedUser,
    @Param('challengeId') challengeId: string,
    @Body() dto: InviteChallengeDto,
  ) {
    return this.challengesService.invite(user, challengeId, dto);
  }

  @Post(':challengeId/cancel')
  @Permissions('challenges.cancel')
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('challengeId') challengeId: string,
  ) {
    return this.challengesService.cancel(user, challengeId);
  }
}
