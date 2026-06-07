import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../../../common/decorators/permissions.decorator.js';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../../auth/types/auth.types.js';
import {
  AdminUsersQueryDto,
  UpdateUserStatusDto,
} from './dto/users-admin.dto.js';
import { UsersAdminService } from './users-admin.service.js';

@ApiTags('Admin Users')
@ApiBearerAuth()
@Controller('admin/users')
export class UsersAdminController {
  constructor(
    @Inject(UsersAdminService)
    private readonly usersAdminService: UsersAdminService,
  ) {}

  @Get()
  @Permissions('users.read')
  list(@Query() query: AdminUsersQueryDto) {
    return this.usersAdminService.list(query);
  }

  @Get(':id')
  @Permissions('users.read')
  get(@Param('id') id: string) {
    return this.usersAdminService.get(id);
  }

  @Patch(':id/status')
  @Permissions('users.manage')
  updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.usersAdminService.updateStatus(user, id, dto);
  }
}
