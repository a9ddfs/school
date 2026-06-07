import { SetMetadata } from '@nestjs/common';

export const WS_PERMISSIONS_KEY = 'wsPermissions';
export const WsPermissions = (...permissions: string[]) =>
  SetMetadata(WS_PERMISSIONS_KEY, permissions);
