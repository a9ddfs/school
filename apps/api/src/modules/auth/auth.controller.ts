import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Public } from '../../common/decorators/public.decorator.js';
import { Permissions } from '../../common/decorators/permissions.decorator.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { AuthCookieService } from './security/cookie.service.js';
import type { AuthenticatedUser } from './types/auth.types.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService)
    private readonly authService: AuthService,
    @Inject(AuthCookieService)
    private readonly cookieService: AuthCookieService,
  ) {}

  @Public()
  @Post('register')
  @ApiOkResponse({ description: 'Registers a student account.' })
  async register(
    @Body() dto: RegisterDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.register(dto, request);
    this.cookieService.setRefreshCookie(response, result.refreshToken);
    return { accessToken: result.accessToken, user: result.user };
  }

  @Public()
  @Post('login')
  @ApiOkResponse({ description: 'Logs in and sets the refresh cookie.' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(dto, request);
    this.cookieService.setRefreshCookie(response, result.refreshToken);
    return { accessToken: result.accessToken, user: result.user };
  }

  @Public()
  @Post('refresh')
  @ApiCookieAuth()
  @ApiOkResponse({ description: 'Rotates the refresh token.' })
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const refreshCookieName =
      process.env.REFRESH_TOKEN_COOKIE_NAME ?? 'qb_refresh';
    const token = request.cookies?.[refreshCookieName] as string | undefined;
    const result = await this.authService.refresh(token, request);
    this.cookieService.setRefreshCookie(response, result.refreshToken);
    return { accessToken: result.accessToken, user: result.user };
  }

  @Post('logout')
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Revokes the current session.' })
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.authService.logout(user);
    this.cookieService.clearRefreshCookie(response);
    return { status: 'ok' };
  }

  @Post('logout-all')
  @ApiBearerAuth()
  @ApiOkResponse({ description: 'Revokes all current user sessions.' })
  async logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.authService.logoutAll(user);
    this.cookieService.clearRefreshCookie(response);
    return { status: 'ok' };
  }

  @Get('me')
  @ApiBearerAuth()
  @Permissions('auth.me.read')
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.me(user);
  }

  @Get('sessions')
  @ApiBearerAuth()
  @Permissions('auth.sessions.read')
  getSessions(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.sessions(user);
  }

  @Delete('sessions/:sessionId')
  @ApiBearerAuth()
  @Permissions('auth.sessions.revoke')
  async revokeSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('sessionId') sessionId: string,
  ) {
    await this.authService.revokeSession(user, sessionId);
    return { status: 'ok' };
  }
}
