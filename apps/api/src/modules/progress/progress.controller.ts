import { Controller, Get, Inject } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import { ProgressService } from './progress.service.js';

@ApiTags('Progress')
@ApiBearerAuth()
@Controller('progress')
@Permissions('progress.read.self')
export class ProgressController {
  constructor(
    @Inject(ProgressService) private readonly progressService: ProgressService,
  ) {}

  @Get('overview')
  overview(@CurrentUser() user: AuthenticatedUser) {
    return this.progressService.overview(user);
  }

  @Get('subjects')
  subjects(@CurrentUser() user: AuthenticatedUser) {
    return this.progressService.subjects(user);
  }

  @Get('daily')
  daily(@CurrentUser() user: AuthenticatedUser) {
    return this.progressService.daily(user);
  }

  @Get('streak')
  streak(@CurrentUser() user: AuthenticatedUser) {
    return this.progressService.streak(user);
  }
}
