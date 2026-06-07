import { INestApplicationContext, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-streams-adapter';
import { createClient, RedisClientType } from 'redis';
import { Server, ServerOptions } from 'socket.io';
import { RealtimeService } from '../realtime.service.js';

export class RedisStreamsIoAdapter extends IoAdapter {
  private readonly logger = new Logger(RedisStreamsIoAdapter.name);
  private redisClient?: RedisClientType;
  private readonly socketIoPath: string;
  private readonly corsOrigin: string;
  private readonly stateRecoveryEnabled: boolean;
  private readonly maxDisconnectionDuration: number;
  private readonly servers: Server[] = [];
  private isClosed = false;

  constructor(
    app: INestApplicationContext,
    private readonly configService: ConfigService,
    private readonly realtimeService: RealtimeService,
  ) {
    super(app);
    this.socketIoPath = this.configService.getOrThrow<string>('SOCKET_IO_PATH');
    this.corsOrigin = this.configService.getOrThrow<string>('CORS_ORIGIN');
    this.stateRecoveryEnabled = this.configService.get<boolean>(
      'SOCKET_CONNECTION_STATE_RECOVERY_ENABLED',
      true,
    );
    this.maxDisconnectionDuration = this.configService.get<number>(
      'SOCKET_CONNECTION_STATE_RECOVERY_MAX_DISCONNECTION_MS',
      120000,
    );
  }

  async connectToRedis() {
    if (this.redisClient?.isOpen) {
      return;
    }

    const redisUrl = this.configService.getOrThrow<string>('REDIS_URL');
    this.redisClient = createClient({ url: redisUrl });
    this.redisClient.on('connect', () =>
      this.logger.log('Adapter Redis client connected'),
    );
    this.redisClient.on('reconnecting', () =>
      this.logger.warn('Adapter Redis client reconnecting'),
    );
    this.redisClient.on('end', () => {
      this.realtimeService.setAdapterRedisStatus('down');
      this.logger.warn('Adapter Redis client disconnected');
    });
    this.redisClient.on('error', (error: Error) =>
      this.logger.error(`Adapter Redis client error: ${error.message}`),
    );

    try {
      await this.redisClient.connect();
      this.realtimeService.setAdapterRedisStatus('up');
    } catch (error) {
      this.realtimeService.setAdapterRedisStatus('down');
      this.logger.error('Failed to connect Redis Streams Adapter client');
      throw error;
    }
  }

  createIOServer(port: number, options?: ServerOptions) {
    if (!this.redisClient) {
      throw new Error('Redis Streams Adapter client is not connected.');
    }

    const serverOptions: Partial<ServerOptions> = {
      ...options,
      path: this.socketIoPath,
      cors: {
        origin: this.corsOrigin,
        credentials: true,
      },
      allowRequest: (request, callback) => {
        const origin = request.headers.origin;
        callback(null, !origin || origin === this.corsOrigin);
      },
      transports: ['websocket', 'polling'],
      maxHttpBufferSize: 16 * 1024,
    };

    if (this.stateRecoveryEnabled) {
      serverOptions.connectionStateRecovery = {
        maxDisconnectionDuration: this.maxDisconnectionDuration,
        skipMiddlewares: false,
      };
    }

    const server = super.createIOServer(port, serverOptions) as Server;
    server.adapter(createAdapter(this.redisClient));
    this.servers.push(server);
    return server;
  }

  async close() {
    if (this.isClosed) {
      return;
    }

    this.isClosed = true;
    for (const server of this.servers) {
      for (const namespace of server._nsps.values()) {
        void namespace.adapter.close();
      }

      await new Promise<void>((resolve) => {
        void server.close(() => resolve());
      });
    }

    if (this.redisClient) {
      try {
        if (this.redisClient.isOpen) {
          await this.redisClient.quit();
        }
      } finally {
        try {
          this.redisClient.destroy();
        } catch {
          // The Redis client may already be closed after quit().
        }
      }
    }

    this.realtimeService.setAdapterRedisStatus('down');
  }
}
