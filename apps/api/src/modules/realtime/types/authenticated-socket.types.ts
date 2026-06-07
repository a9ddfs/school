import { Socket } from 'socket.io';

export interface AuthenticatedSocketUser {
  userId: string;
  sessionId: string;
  username: string;
  displayName: string;
  roles: string[];
  permissions: string[];
}

export type AuthenticatedSocket = Omit<Socket, 'data'> & {
  data: {
    authUser?: AuthenticatedSocketUser;
  };
};
