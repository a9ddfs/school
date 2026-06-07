import crypto from 'node:crypto';
import path from 'node:path';
import { config as loadEnv } from 'dotenv';
import { Pool } from 'pg';

loadEnv({ path: path.resolve(process.cwd(), '../../.env'), quiet: true });
loadEnv({ path: path.resolve(process.cwd(), '.env'), quiet: true });

const apiBaseUrl = process.env.API_URL ?? 'http://localhost:4000';
const usernamePrefix = 'smoke_socket_';

export interface SmokeAuthSession {
  username: string;
  accessToken: string;
  refreshCookie: string;
  logout(): Promise<void>;
  cleanup(): Promise<void>;
}

export async function createSmokeAuthSession(): Promise<SmokeAuthSession> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Smoke auth sessions cannot run in production.');
  }

  const username = `${usernamePrefix}${Date.now()}_${crypto
    .randomBytes(4)
    .toString('hex')}`;
  const password = `Smoke-${crypto.randomBytes(18).toString('base64url')}1!`;
  const response = await fetch(`${apiBaseUrl}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      username,
      password,
      displayName: 'Socket Smoke User',
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to create smoke auth session.');
  }

  const body = (await response.json()) as { accessToken?: string };
  const setCookie = response.headers.get('set-cookie') ?? '';
  const refreshCookie = setCookie.split(';')[0] ?? '';

  if (!body.accessToken || !refreshCookie.startsWith('qb_refresh=')) {
    throw new Error('Smoke auth response was incomplete.');
  }

  return {
    username,
    accessToken: body.accessToken,
    refreshCookie,
    async logout() {
      await fetch(`${apiBaseUrl}/api/v1/auth/logout`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${body.accessToken}`,
          cookie: refreshCookie,
        },
      }).catch(() => undefined);
    },
    async cleanup() {
      await cleanupSmokeUser(username);
    },
  };
}

async function cleanupSmokeUser(username: string) {
  if (
    process.env.NODE_ENV === 'production' ||
    !username.startsWith(usernamePrefix)
  ) {
    throw new Error('Refusing unsafe smoke user cleanup.');
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required for smoke cleanup.');
  }

  const pool = new Pool({ connectionString, allowExitOnIdle: true });
  try {
    const users = await pool.query<{ id: string }>(
      'SELECT id FROM users WHERE username = $1',
      [username],
    );
    const ids = users.rows.map((row) => row.id);
    if (ids.length === 0) {
      return;
    }

    await pool.query('DELETE FROM user_sessions WHERE user_id = ANY($1)', [ids]);
    await pool.query('DELETE FROM user_roles WHERE user_id = ANY($1)', [ids]);
    await pool.query('DELETE FROM audit_logs WHERE user_id = ANY($1)', [ids]);
    await pool.query('DELETE FROM users WHERE id = ANY($1)', [ids]);
  } finally {
    await pool.end();
  }
}
