import { Reflector } from '@nestjs/core';
import { WsException } from '@nestjs/websockets';
import { SocketAuthService } from './socket-auth.service.js';
import { WsPermissionsGuard } from './guards/ws-permissions.guard.js';

function socket(handshake: Record<string, unknown>) {
  return {
    handshake,
    data: {},
  } as unknown as Parameters<SocketAuthService['extractAccessToken']>[0];
}

describe('SocketAuthService', () => {
  const service = new SocketAuthService(
    {} as ConstructorParameters<typeof SocketAuthService>[0],
    {} as ConstructorParameters<typeof SocketAuthService>[1],
  );

  it('extracts access token from handshake auth', () => {
    expect(
      service.extractAccessToken(
        socket({ auth: { accessToken: 'access-token' }, headers: {} }),
      ),
    ).toBe('access-token');
  });

  it('extracts bearer access token from headers', () => {
    expect(
      service.extractAccessToken(
        socket({
          auth: {},
          headers: { authorization: 'Bearer header-token' },
        }),
      ),
    ).toBe('header-token');
  });

  it('rejects query string tokens and missing tokens', () => {
    expect(
      service.extractAccessToken(
        socket({ auth: {}, headers: {}, query: { token: 'query-token' } }),
      ),
    ).toBeUndefined();
    expect(
      service.extractAccessToken(socket({ auth: {}, headers: {} })),
    ).toBeUndefined();
  });
});

describe('WsPermissionsGuard', () => {
  it('allows sockets with required permission', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['challenges.join']),
    } as unknown as Reflector;
    const guard = new WsPermissionsGuard(reflector);
    const context = contextWithPermissions(['challenges.join']);

    expect(guard.canActivate(context)).toBe(true);
  });

  it('throws a safe WsException when permission is missing', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['challenges.join']),
    } as unknown as Reflector;
    const guard = new WsPermissionsGuard(reflector);
    const context = contextWithPermissions([]);

    expect(() => guard.canActivate(context)).toThrow(WsException);
  });
});

function contextWithPermissions(permissions: string[]) {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToWs: () => ({
      getClient: () => ({
        data: {
          authUser: {
            permissions,
          },
        },
      }),
    }),
  } as unknown as Parameters<WsPermissionsGuard['canActivate']>[0];
}
