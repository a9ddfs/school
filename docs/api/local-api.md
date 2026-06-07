# Local API

## التشغيل

شغل الخدمات المحلية أولاً:

```powershell
pnpm docker:up
```

ثم شغل API:

```powershell
pnpm dev:api
```

يبني هذا الأمر حزمتي `@question-bank/validation` و`@question-bank/database` ثم يشغل NestJS محلياً.

## الروابط

- API: `http://localhost:4000/api/v1`
- Swagger: `http://localhost:4000/api/docs`

## Health endpoints

```powershell
Invoke-RestMethod http://localhost:4000/api/v1/health
Invoke-RestMethod http://localhost:4000/api/v1/health/database
Invoke-RestMethod http://localhost:4000/api/v1/health/redis
```

## فحص PostgreSQL

```powershell
pnpm db:prisma:verify
pnpm db:verify
```

## فحص Redis

```powershell
docker exec question-bank-redis redis-cli ping
```

النتيجة المتوقعة:

```text
PONG
```

## أوامر التطوير

```powershell
pnpm --filter api typecheck
pnpm --filter api lint
pnpm --filter api build
pnpm --filter api test:e2e
```

## تنبيهات

- لا تعرض `DATABASE_URL` أو `REDIS_URL` أو JWT secrets في السجلات أو الاستجابات.
- endpoints الحالية للقراءة والتحقق فقط.
- لا تستخدم `prisma db push` أو `prisma migrate reset` على قاعدة البيانات المستوردة.
