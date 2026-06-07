import { Request } from 'express';

export interface AuthenticatedUser {
  id: string;
  username: string;
  displayName: string;
  status: string;
  sessionId: string;
  roles: string[];
  permissions: string[];
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}

export interface JwtAccessPayload {
  sub: string;
  sid: string;
  type: 'access';
}

export interface RequestFingerprint {
  ipHash?: string;
  userAgentHash?: string;
}
