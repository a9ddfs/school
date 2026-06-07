import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { WsException } from '@nestjs/websockets';
import { WS_PERMISSIONS_KEY } from '../decorators/ws-permissions.decorator.js';
import { AuthenticatedSocket } from '../../types/authenticated-socket.types.js';

@Injectable()
export class WsPermissionsGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      WS_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const socket = context.switchToWs().getClient<AuthenticatedSocket>();
    const permissions = new Set(socket.data.authUser?.permissions ?? []);
    const allowed = requiredPermissions.every((permission) =>
      permissions.has(permission),
    );

    if (!allowed) {
      throw new WsException('Insufficient realtime permissions');
    }

    return true;
  }
}
