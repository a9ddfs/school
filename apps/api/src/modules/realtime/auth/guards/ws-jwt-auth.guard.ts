import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { SocketAuthService } from '../socket-auth.service.js';
import { AuthenticatedSocket } from '../../types/authenticated-socket.types.js';

@Injectable()
export class WsJwtAuthGuard implements CanActivate {
  constructor(
    @Inject(SocketAuthService)
    private readonly socketAuthService: SocketAuthService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const socket = context.switchToWs().getClient<AuthenticatedSocket>();
    try {
      await this.socketAuthService.validateAuthenticatedSocket(socket);
      return true;
    } catch {
      throw new WsException('Unauthorized realtime event');
    }
  }
}
