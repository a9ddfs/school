export const CHALLENGES_NAMESPACE = '/challenges';

export interface RealtimeConnection {
  socketId: string;
  namespace: string;
  connectedAt: string;
}

export interface RealtimeStatus {
  status: 'up' | 'down';
  namespace: string;
  adapter: 'redis-streams';
  authentication: 'required';
  connectedSockets: number;
  redis: 'up' | 'down';
}

export interface RealtimeConnectedPayload {
  socketId: string;
  namespace: string;
  timestamp: string;
  message: 'Realtime connection established';
}

export interface HealthPongPayload {
  requestId?: string;
  receivedAt: string;
  respondedAt: string;
  socketId: string;
}
