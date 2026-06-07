import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import { FavoritesQueryDto, UpdateFavoriteDto } from './dto/favorites.dto.js';
import { FavoritesService } from './favorites.service.js';

@ApiTags('Favorites')
@ApiBearerAuth()
@Controller('favorites')
export class FavoritesController {
  constructor(
    @Inject(FavoritesService)
    private readonly favoritesService: FavoritesService,
  ) {}

  @Get()
  @Permissions('favorites.read.self')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: FavoritesQueryDto,
  ) {
    return this.favoritesService.list(user, query);
  }

  @Post(':questionId')
  @Permissions('favorites.manage.self')
  add(
    @CurrentUser() user: AuthenticatedUser,
    @Param('questionId') questionId: string,
  ) {
    return this.favoritesService.add(user, questionId);
  }

  @Patch(':questionId')
  @Permissions('favorites.manage.self')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('questionId') questionId: string,
    @Body() dto: UpdateFavoriteDto,
  ) {
    return this.favoritesService.update(user, questionId, dto);
  }

  @Delete(':questionId')
  @Permissions('favorites.manage.self')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('questionId') questionId: string,
  ) {
    return this.favoritesService.remove(user, questionId);
  }
}
