import { AuthenticatedSocket } from '../types/authenticated-socket.types.js';
import { SocketAuthService } from './socket-auth.service.js';

export function createSocketAuthMiddleware(
  socketAuthService: SocketAuthService,
) {
  return async (socket: AuthenticatedSocket, next: (error?: Error) => void) => {
    try {
      await socketAuthService.authenticateHandshake(socket);
      next();
    } catch {
      next(new Error('Unauthorized realtime connection'));
    }
  };
}
