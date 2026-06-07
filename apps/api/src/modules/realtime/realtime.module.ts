import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ChallengesModule } from '../challenges/challenges.module.js';
import { MatchmakingModule } from '../matchmaking/matchmaking.module.js';
import { SocketAuthService } from './auth/socket-auth.service.js';
import { WsJwtAuthGuard } from './auth/guards/ws-jwt-auth.guard.js';
import { WsPermissionsGuard } from './auth/guards/ws-permissions.guard.js';
import { RealtimeGateway } from './realtime.gateway.js';
import { RealtimeService } from './realtime.service.js';

@Module({
  imports: [JwtModule.register({}), ChallengesModule, MatchmakingModule],
  providers: [
    RealtimeGateway,
    RealtimeService,
    SocketAuthService,
    WsJwtAuthGuard,
    WsPermissionsGuard,
  ],
  exports: [RealtimeService],
})
export class RealtimeModule {}
