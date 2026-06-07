import { Inject, Logger, UseFilters, UseGuards } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Namespace, Socket } from 'socket.io';
import type { AuthenticatedSocket } from './types/authenticated-socket.types.js';
import { WsExceptionFilter } from '../../common/filters/ws-exception.filter.js';
import { WsPermissions } from './auth/decorators/ws-permissions.decorator.js';
import { WsJwtAuthGuard } from './auth/guards/ws-jwt-auth.guard.js';
import { WsPermissionsGuard } from './auth/guards/ws-permissions.guard.js';
import { createSocketAuthMiddleware } from './auth/socket-auth.middleware.js';
import { SocketAuthService } from './auth/socket-auth.service.js';
import { RealtimePingDto } from './dto/realtime-ping.dto.js';
import { RealtimeService } from './realtime.service.js';
import { CHALLENGES_NAMESPACE } from './types/realtime.types.js';
import { ChallengesService } from '../challenges/challenges.service.js';
import {
  ChallengeAnswerDto,
  CreateChallengeDto,
} from '../challenges/dto/challenges.dto.js';
import { MatchmakingService } from '../matchmaking/matchmaking.service.js';
import { MatchmakingJoinDto } from '../matchmaking/dto/matchmaking.dto.js';

@UseFilters(new WsExceptionFilter())
@WebSocketGateway({
  namespace: CHALLENGES_NAMESPACE,
})
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  private readonly server!: Namespace;

  private readonly logger = new Logger(RealtimeGateway.name);
  private authMiddlewareAttached = false;

  constructor(
    @Inject(RealtimeService) private readonly realtimeService: RealtimeService,
    @Inject(SocketAuthService)
    private readonly socketAuthService: SocketAuthService,
    @Inject(ChallengesService)
    private readonly challengesService: ChallengesService,
    @Inject(MatchmakingService)
    private readonly matchmakingService: MatchmakingService,
  ) {}

  afterInit(server: Namespace) {
    if (this.authMiddlewareAttached) {
      return;
    }

    const middleware = createSocketAuthMiddleware(this.socketAuthService);
    server.use((socket, next) => {
      void middleware(socket as AuthenticatedSocket, next);
    });
    this.authMiddlewareAttached = true;
  }

  handleConnection(socket: AuthenticatedSocket) {
    this.realtimeService.addConnection(socket.id, CHALLENGES_NAMESPACE);
    socket.emit('realtime:connected', {
      socketId: socket.id,
      userId: socket.data.authUser?.userId,
      namespace: CHALLENGES_NAMESPACE,
      timestamp: new Date().toISOString(),
      message: 'Realtime connection established',
    });
  }

  handleDisconnect(socket: Socket) {
    this.realtimeService.removeConnection(socket.id);
    this.logger.log(
      `Socket disconnected: ${socket.id}; reason=${socket.disconnected ? 'client namespace disconnect' : 'unknown'}; timestamp=${new Date().toISOString()}`,
    );
  }

  @SubscribeMessage('health:ping')
  @UseGuards(WsJwtAuthGuard)
  async handleHealthPing(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    const dto = plainToInstance(RealtimePingDto, payload ?? {});
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length > 0) {
      throw new WsException('Invalid realtime payload');
    }

    const receivedAt = new Date().toISOString();
    const response = {
      requestId: dto.requestId,
      receivedAt,
      respondedAt: new Date().toISOString(),
      socketId: socket.id,
    };

    socket.emit('health:pong', response);
    return response;
  }

  @SubscribeMessage('auth:whoami')
  @UseGuards(WsJwtAuthGuard)
  handleWhoAmI(@ConnectedSocket() socket: AuthenticatedSocket) {
    const authUser = socket.data.authUser;
    if (!authUser) {
      throw new WsException('Unauthorized realtime event');
    }

    const response = {
      userId: authUser.userId,
      username: authUser.username,
      displayName: authUser.displayName,
      roles: authUser.roles,
      permissions: authUser.permissions,
      sessionId: authUser.sessionId,
      timestamp: new Date().toISOString(),
    };
    socket.emit('auth:identity', response);
    return response;
  }

  @SubscribeMessage('challenge:create')
  @UseGuards(WsJwtAuthGuard, WsPermissionsGuard)
  @WsPermissions('challenges.create')
  async handleChallengeCreate(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    const user = this.socketUser(socket);
    const dto = await validatePayload(CreateChallengeDto, payload);
    const challenge = await this.challengesService.create(user, dto);
    await socket.join(challenge.id);
    socket.emit('challenge:created', challenge);
    return challenge;
  }

  @SubscribeMessage('challenge:join')
  @UseGuards(WsJwtAuthGuard, WsPermissionsGuard)
  @WsPermissions('challenges.join')
  async handleChallengeJoin(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: { challengeId?: string },
  ) {
    const user = this.socketUser(socket);
    const challengeId = requireChallengeId(payload);
    const challenge = await this.challengesService.join(user, challengeId);
    await socket.join(challenge.id);
    this.server.to(challenge.id).emit('challenge:player_joined', challenge);
    socket.emit('challenge:joined', challenge);
    return challenge;
  }

  @SubscribeMessage('challenge:leave')
  @UseGuards(WsJwtAuthGuard, WsPermissionsGuard)
  @WsPermissions('challenges.join')
  async handleChallengeLeave(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: { challengeId?: string },
  ) {
    const user = this.socketUser(socket);
    const challengeId = requireChallengeId(payload);
    const challenge = await this.challengesService.leave(user, challengeId);
    await socket.leave(challengeId);
    this.server.to(challengeId).emit('challenge:player_left', challenge);
    socket.emit('challenge:left', challenge);
    return challenge;
  }

  @SubscribeMessage('challenge:ready')
  @UseGuards(WsJwtAuthGuard, WsPermissionsGuard)
  @WsPermissions('challenges.join')
  async handleChallengeReady(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: { challengeId?: string },
  ) {
    const user = this.socketUser(socket);
    const challengeId = requireChallengeId(payload);
    const challenge = await this.challengesService.ready(user, challengeId);
    await socket.join(challengeId);
    this.server.to(challengeId).emit('challenge:ready_updated', challenge);
    return challenge;
  }

  @SubscribeMessage('challenge:start')
  @UseGuards(WsJwtAuthGuard, WsPermissionsGuard)
  @WsPermissions('challenges.create')
  async handleChallengeStart(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: { challengeId?: string },
  ) {
    const user = this.socketUser(socket);
    const challengeId = requireChallengeId(payload);
    const question = await this.challengesService.start(user, challengeId);
    this.server.to(challengeId).emit('challenge:started', {
      challengeId,
      timestamp: new Date().toISOString(),
    });
    this.server.to(challengeId).emit('challenge:question', question);
    return question;
  }

  @SubscribeMessage('challenge:answer')
  @UseGuards(WsJwtAuthGuard, WsPermissionsGuard)
  @WsPermissions('challenges.join')
  async handleChallengeAnswer(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    const user = this.socketUser(socket);
    const body = payload as { challengeId?: string };
    const challengeId = requireChallengeId(body);
    const dto = await validatePayload(ChallengeAnswerDto, payload);
    const result = await this.challengesService.answer(user, challengeId, dto);
    socket.emit('challenge:answer_result', result);
    const state = await this.challengesService.currentState(user, challengeId);
    this.server.to(challengeId).emit('challenge:score_updated', state);
    this.server.to(challengeId).emit('challenge:leaderboard_updated', state);
    return result;
  }

  @SubscribeMessage('challenge:state')
  @UseGuards(WsJwtAuthGuard, WsPermissionsGuard)
  @WsPermissions('challenges.read.self')
  async handleChallengeState(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: { challengeId?: string },
  ) {
    const user = this.socketUser(socket);
    const challengeId = requireChallengeId(payload);
    const state = await this.challengesService.currentState(user, challengeId);
    socket.emit('challenge:joined', state);
    return state;
  }

  @SubscribeMessage('challenge:invite')
  @UseGuards(WsJwtAuthGuard, WsPermissionsGuard)
  @WsPermissions('challenges.invite')
  async handleChallengeInvite(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: { challengeId?: string; inviteeId?: string },
  ) {
    const user = this.socketUser(socket);
    const challengeId = requireChallengeId(payload);
    if (!payload.inviteeId) {
      throw new WsException('Invalid realtime payload');
    }
    const challenge = await this.challengesService.invite(user, challengeId, {
      inviteeId: payload.inviteeId,
    });
    socket.emit('challenge:created', challenge);
    return challenge;
  }

  @SubscribeMessage('challenge:next')
  @UseGuards(WsJwtAuthGuard, WsPermissionsGuard)
  @WsPermissions('challenges.create')
  handleChallengeNext() {
    throw new WsException('Challenge next is not available yet');
  }

  @SubscribeMessage('matchmaking:join')
  @UseGuards(WsJwtAuthGuard, WsPermissionsGuard)
  @WsPermissions('challenges.join')
  async handleMatchmakingJoin(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    const user = this.socketUser(socket);
    const dto = await validatePayload(MatchmakingJoinDto, payload);
    const result = await this.matchmakingService.join(user, dto);
    if (result.matched) {
      socket.emit('matchmaking:matched', result);
      return result;
    }
    socket.emit('matchmaking:join', result);
    return result;
  }

  @SubscribeMessage('matchmaking:cancel')
  @UseGuards(WsJwtAuthGuard, WsPermissionsGuard)
  @WsPermissions('challenges.join')
  async handleMatchmakingCancel(
    @ConnectedSocket() socket: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    const user = this.socketUser(socket);
    const dto = await validatePayload(MatchmakingJoinDto, payload);
    const result = await this.matchmakingService.cancel(user, dto);
    socket.emit('matchmaking:error', result);
    return result;
  }

  private socketUser(socket: AuthenticatedSocket) {
    const authUser = socket.data.authUser;
    if (!authUser) {
      throw new WsException('Unauthorized realtime event');
    }
    return {
      id: authUser.userId,
      username: authUser.username,
      displayName: authUser.displayName,
      status: 'ACTIVE',
      roles: authUser.roles,
      permissions: authUser.permissions,
      sessionId: authUser.sessionId,
    };
  }
}

async function validatePayload<TPayload extends object>(
  Dto: new () => TPayload,
  payload: unknown,
) {
  const dto = plainToInstance(Dto, payload ?? {});
  const errors = await validate(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  if (errors.length > 0) {
    throw new WsException('Invalid realtime payload');
  }
  return dto;
}

function requireChallengeId(payload: { challengeId?: string } | undefined) {
  if (!payload?.challengeId || !/^c[a-z0-9]{20,}$/i.test(payload.challengeId)) {
    throw new WsException('Invalid realtime payload');
  }
  return payload.challengeId;
}
