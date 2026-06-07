import { z } from 'zod';

const portSchema = z.coerce.number().int().positive();
const urlSchema = z.string().url();
const booleanStringSchema = z
  .union([z.boolean(), z.string()])
  .transform((value) => {
    if (typeof value === 'boolean') {
      return value;
    }

    return value.toLowerCase() === 'true';
  });
const slashPathSchema = z.string().min(1).startsWith('/');
const optionalStringSchema = z
  .string()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    WEB_PORT: portSchema.default(3000),
    API_PORT: portSchema.default(4000),
    DATABASE_URL: z.string().url().refine((value) => value.startsWith('postgresql://') || value.startsWith('postgres://'), {
      message: 'DATABASE_URL must be a PostgreSQL connection URL'
    }),
    REDIS_URL: z.string().url().refine((value) => value.startsWith('redis://') || value.startsWith('rediss://'), {
      message: 'REDIS_URL must be a Redis connection URL'
    }),
    WEB_URL: urlSchema,
    API_URL: urlSchema,
    CORS_ORIGIN: urlSchema,
    SOCKET_IO_PATH: slashPathSchema.default('/socket.io'),
    SOCKET_CHALLENGES_NAMESPACE: slashPathSchema.default('/challenges'),
    SOCKET_CONNECTION_STATE_RECOVERY_ENABLED: booleanStringSchema.default(true),
    SOCKET_CONNECTION_STATE_RECOVERY_MAX_DISCONNECTION_MS: z.coerce.number().int().positive().default(120000),
    JWT_ACCESS_SECRET: z.string().min(1),
    JWT_REFRESH_SECRET: z.string().min(1),
    JWT_ACCESS_EXPIRES_IN: z.string().min(1),
    JWT_REFRESH_EXPIRES_IN: z.string().min(1),
    ACCESS_TOKEN_COOKIE_NAME: z.string().min(1).default('qb_access'),
    REFRESH_TOKEN_COOKIE_NAME: z.string().min(1).default('qb_refresh'),
    ACCESS_TOKEN_EXPIRES_IN: z.string().min(1).default('15m'),
    REFRESH_TOKEN_EXPIRES_IN_DAYS: z.coerce.number().int().positive().default(30),
    COOKIE_SECURE: booleanStringSchema.default(false),
    COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    COOKIE_DOMAIN: optionalStringSchema,
    AUTH_RATE_LIMIT_LOGIN_MAX: z.coerce.number().int().positive().default(5),
    AUTH_RATE_LIMIT_LOGIN_WINDOW_SECONDS: z.coerce.number().int().positive().default(900),
    AUTH_RATE_LIMIT_REGISTER_MAX: z.coerce.number().int().positive().default(5),
    AUTH_RATE_LIMIT_REGISTER_WINDOW_SECONDS: z.coerce.number().int().positive().default(3600),
    SECURITY_HASH_SECRET: z.string().min(1),
    TRUST_PROXY: booleanStringSchema.default(false)
  })
  .superRefine((env, context) => {
    if (env.COOKIE_SAME_SITE === 'none' && !env.COOKIE_SECURE) {
      context.addIssue({
        code: 'custom',
        path: ['COOKIE_SECURE'],
        message: 'COOKIE_SECURE must be true when COOKIE_SAME_SITE is none'
      });
    }

    if (env.NODE_ENV === 'production') {
      if (!env.COOKIE_SECURE) {
        context.addIssue({
          code: 'custom',
          path: ['COOKIE_SECURE'],
          message: 'COOKIE_SECURE must be true in production'
        });
      }

      if (env.JWT_ACCESS_SECRET.length < 32) {
        context.addIssue({
          code: 'custom',
          path: ['JWT_ACCESS_SECRET'],
          message: 'JWT_ACCESS_SECRET must be at least 32 characters in production'
        });
      }

      if (env.JWT_REFRESH_SECRET.length < 32) {
        context.addIssue({
          code: 'custom',
          path: ['JWT_REFRESH_SECRET'],
          message: 'JWT_REFRESH_SECRET must be at least 32 characters in production'
        });
      }

      if (env.SECURITY_HASH_SECRET.length < 32) {
        context.addIssue({
          code: 'custom',
          path: ['SECURITY_HASH_SECRET'],
          message: 'SECURITY_HASH_SECRET must be at least 32 characters in production'
        });
      }
    }
  });

export type AppEnvironment = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): AppEnvironment {
  const parsed = envSchema.safeParse(config);

  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  return parsed.data;
}
