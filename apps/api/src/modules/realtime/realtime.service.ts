import { Injectable } from '@nestjs/common';
import {
  CHALLENGES_NAMESPACE,
  RealtimeConnection,
  RealtimeStatus,
} from './types/realtime.types.js';

@Injectable()
export class RealtimeService {
  private readonly connections = new Map<string, RealtimeConnection>();
  private adapterRedisStatus: 'up' | 'down' = 'down';

  addConnection(socketId: string, namespace: string) {
    this.connections.set(socketId, {
      socketId,
      namespace,
      connectedAt: new Date().toISOString(),
    });
  }

  removeConnection(socketId: string) {
    this.connections.delete(socketId);
  }

  getConnectionsCount() {
    return this.connections.size;
  }

  setAdapterRedisStatus(status: 'up' | 'down') {
    this.adapterRedisStatus = status;
  }

  getStatus(): RealtimeStatus {
    return {
      status: this.adapterRedisStatus === 'up' ? 'up' : 'down',
      namespace: CHALLENGES_NAMESPACE,
      adapter: 'redis-streams',
      authentication: 'required',
      connectedSockets: this.getConnectionsCount(),
      redis: this.adapterRedisStatus,
    };
  }
}
