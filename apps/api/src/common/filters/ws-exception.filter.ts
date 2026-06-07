import { ArgumentsHost, Catch, Logger } from '@nestjs/common';
import { BaseWsExceptionFilter, WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';

@Catch(WsException)
export class WsExceptionFilter extends BaseWsExceptionFilter {
  private readonly logger = new Logger(WsExceptionFilter.name);

  catch(exception: WsException, host: ArgumentsHost) {
    const client = host.switchToWs().getClient<Socket>();
    this.logger.warn(
      `WebSocket error for socket ${client.id}: ${exception.message}`,
    );
    const code =
      exception.message === 'Unauthorized realtime event'
        ? 'UNAUTHORIZED'
        : exception.message === 'Insufficient realtime permissions'
          ? 'FORBIDDEN'
          : 'VALIDATION_ERROR';
    const message =
      code === 'UNAUTHORIZED'
        ? 'Unauthorized realtime event'
        : code === 'FORBIDDEN'
          ? 'Insufficient realtime permissions'
          : 'Invalid realtime payload';

    client.emit('realtime:error', {
      code,
      message,
    });
  }
}
