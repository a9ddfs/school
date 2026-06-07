# SECURITY AUDIT 01 - Architecture Review

تاريخ التدقيق: 2026-06-07  
نطاق هذه المرحلة: فهم بنية المشروع ونقاط الدخول والملفات الحساسة فقط.  
منهجية العمل: مراجعة ساكنة للملفات الفعلية داخل `E:\question-bank-platform` بدون تشغيل اختبارات تخريبية، وبدون تعديل منطق العمل أو قاعدة البيانات.

## 1. ملخص المشروع

المشروع هو منصة تعليمية عربية لبنك أسئلة، مبنية كـ monorepo باستخدام pnpm workspaces. المنصة تحتوي على:

- واجهة طلاب Next.js.
- لوحة إدارة Next.js.
- API مبني بـ NestJS.
- قاعدة بيانات PostgreSQL عبر Prisma.
- Redis للصحة، rate limiting، cache، وSocket.IO Redis Streams Adapter.
- Socket.IO للتحديات اللحظية.
- Docker/Nginx لإعداد نشر محلي/إنتاجي.

المشروع ليس تطبيق هاتف في هذه المرحلة، لذلك لا ينطبق OWASP MASVS حاليًا إلا إذا أضيف تطبيق جوال لاحقًا.

## 2. التقنيات والمكونات

| الطبقة | التقنية | الملفات الرئيسية |
| --- | --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS | `apps/web` |
| Backend | NestJS 11, TypeScript ESM | `apps/api` |
| Database ORM | Prisma ORM 7 | `packages/database` |
| Validation | Zod env validation | `packages/validation` |
| Database | PostgreSQL 17 via Docker | `docker-compose.yml`, `packages/database/prisma/schema.prisma` |
| Cache/Realtime infra | Redis 7, ioredis, redis package, Redis Streams Adapter | `apps/api/src/modules/redis`, `apps/api/src/modules/realtime` |
| Realtime | Socket.IO namespace `/challenges` | `apps/api/src/modules/realtime/realtime.gateway.ts` |
| Deployment | Docker Compose, Dockerfiles, Nginx reverse proxy | `docker-compose.production.yml`, `infrastructure/nginx` |

## 3. حدود النظام

### Frontend

- التطبيق العام والطلابي: `apps/web/src/app`.
- لوحة الإدارة: `apps/web/src/app/admin`.
- حالة المصادقة في الواجهة: `apps/web/src/components/auth-provider.tsx`.
- عميل API: `apps/web/src/lib/api.ts`.
- PWA/service worker: `apps/web/public/sw.js`.

### Backend

ملف تجميع الوحدات: `apps/api/src/app.module.ts`.

الوحدات المحملة:

- `DatabaseModule`
- `RedisModule`
- `RealtimeModule`
- `AuthModule`
- `AdminModule`
- `CatalogModule`
- `MatchmakingModule`
- `ChallengesModule`
- `ProfileModule`
- `FavoritesModule`
- `ProgressModule`
- `GamificationModule`
- `NotificationsModule`
- `ExamsModule`
- `MinisterialModelsModule`
- `HealthModule`

### قاعدة البيانات

ملف النموذج: `packages/database/prisma/schema.prisma`.

نماذج حساسة أو مركزية:

- `User`
- `UserSession`
- `Role`
- `Permission`
- `AuditLog`
- `questions`
- `question_options`
- `StudentProfile`
- `ExamAttempt`
- `Challenge`
- `Notification`

### لوحة الإدارة

صفحات الإدارة موجودة تحت:

- `apps/web/src/app/admin`

واجهات الإدارة الخلفية موجودة تحت:

- `apps/api/src/modules/admin`
- `apps/api/src/modules/ministerial-models/ministerial-models-admin.controller.ts`

## 4. نقاط الدخول الرئيسية

### HTTP API

كل HTTP API يعمل تحت prefix:

```text
/api/v1
```

Swagger في غير الإنتاج:

```text
/api/docs
```

### Socket.IO

Namespace:

```text
/challenges
```

Path:

```text
/socket.io
```

### Web

الواجهة تعمل محليًا عادة على:

```text
http://localhost:3000
```

### API

الخادم يعمل محليًا عادة على:

```text
http://localhost:4000
```

## 5. صفحات Next.js

### صفحات عامة

- `/`
- `/login`
- `/register`

### صفحات الطالب

- `/dashboard`
- `/catalog`
- `/catalog/[gradeId]`
- `/subjects/[subjectId]`
- `/exams/new`
- `/exams/[attemptId]`
- `/exams/[attemptId]/result`
- `/exams/history`
- `/wrong-answers`
- `/favorites`
- `/profile`
- `/progress`
- `/ministerial-models`
- `/ministerial-models/[modelId]`
- `/challenges`
- `/challenges/create`
- `/challenges/join`
- `/challenges/[challengeId]`
- `/leaderboard`
- `/achievements`
- `/notifications`
- `/system-status`

### صفحات الإدارة

- `/admin`
- `/admin/catalog`
- `/admin/catalog/grades`
- `/admin/catalog/tracks`
- `/admin/catalog/subjects`
- `/admin/catalog/units`
- `/admin/catalog/lessons`
- `/admin/classifications`
- `/admin/questions`
- `/admin/ministerial-models`
- `/admin/users`
- `/admin/audit-logs`
- `/admin/system-status`

ملاحظة أمنية معمارية: صفحات الإدارة تحتوي حارس واجهة، لكن الحماية الفعلية يجب أن تبقى في Backend. هذا سيتم فحصه تفصيليًا في مرحلة الصلاحيات.

## 6. API Endpoints

### Health

| Method | Endpoint | حماية |
| --- | --- | --- |
| GET | `/api/v1/health` | Public |
| GET | `/api/v1/health/database` | Public |
| GET | `/api/v1/health/redis` | Public |
| GET | `/api/v1/health/realtime` | Public |

### Auth

| Method | Endpoint | حماية |
| --- | --- | --- |
| POST | `/api/v1/auth/register` | Public |
| POST | `/api/v1/auth/login` | Public |
| POST | `/api/v1/auth/refresh` | Public |
| POST | `/api/v1/auth/logout` | Authenticated |
| POST | `/api/v1/auth/logout-all` | Authenticated |
| GET | `/api/v1/auth/me` | `auth.me.read` |
| GET | `/api/v1/auth/sessions` | `auth.sessions.read` |
| DELETE | `/api/v1/auth/sessions/:sessionId` | `auth.sessions.revoke` |

### Catalog

| Method | Endpoint | حماية |
| --- | --- | --- |
| GET | `/api/v1/catalog/grades` | `catalog.read` |
| GET | `/api/v1/catalog/grades/:gradeId/tracks` | `catalog.read` |
| GET | `/api/v1/catalog/grades/:gradeId/subjects` | `catalog.read` |
| GET | `/api/v1/catalog/subjects/:subjectId/units` | `catalog.read` |
| GET | `/api/v1/catalog/units/:unitId/lessons` | `catalog.read` |
| GET | `/api/v1/catalog/subjects/:subjectId/statistics` | `catalog.read` |
| GET | `/api/v1/catalog/questions` | `catalog.read` |

### Exams

| Method | Endpoint | حماية |
| --- | --- | --- |
| POST | `/api/v1/exams/attempts` | `exams.take` |
| GET | `/api/v1/exams/attempts/:attemptId` | `exams.read.self` |
| POST | `/api/v1/exams/attempts/:attemptId/answers` | `exams.take` |
| POST | `/api/v1/exams/attempts/:attemptId/finish` | `exams.take` |
| GET | `/api/v1/exams/attempts/:attemptId/result` | `exams.read.self` |
| GET | `/api/v1/exams/history` | `exams.read.self` |
| GET | `/api/v1/exams/wrong-answers` | `wrong_answers.read.self` |
| GET | `/api/v1/exams/statistics` | `exams.read.self` |

### Profile, Favorites, Progress

| Method | Endpoint | حماية |
| --- | --- | --- |
| GET | `/api/v1/profile/me` | `profile.read.self` |
| PATCH | `/api/v1/profile/me` | `profile.update.self` |
| GET | `/api/v1/favorites` | `favorites.read.self` |
| POST | `/api/v1/favorites/:questionId` | `favorites.manage.self` |
| PATCH | `/api/v1/favorites/:questionId` | `favorites.manage.self` |
| DELETE | `/api/v1/favorites/:questionId` | `favorites.manage.self` |
| GET | `/api/v1/progress/overview` | `progress.read.self` |
| GET | `/api/v1/progress/subjects` | `progress.read.self` |
| GET | `/api/v1/progress/daily` | `progress.read.self` |
| GET | `/api/v1/progress/streak` | `progress.read.self` |

### Ministerial Models

| Method | Endpoint | حماية |
| --- | --- | --- |
| GET | `/api/v1/ministerial-models` | `ministerial_models.read` |
| GET | `/api/v1/ministerial-models/:modelId` | `ministerial_models.read` |
| POST | `/api/v1/ministerial-models/:modelId/attempts` | `ministerial_models.take` |

### Challenges and Matchmaking

| Method | Endpoint | حماية |
| --- | --- | --- |
| POST | `/api/v1/challenges` | `challenges.create` |
| GET | `/api/v1/challenges/history` | `challenges.read.self` |
| GET | `/api/v1/challenges/:challengeId` | `challenges.read.self` |
| POST | `/api/v1/challenges/:challengeId/invite` | `challenges.invite` |
| POST | `/api/v1/challenges/:challengeId/cancel` | `challenges.cancel` |
| POST | `/api/v1/matchmaking/join` | `challenges.join` |
| POST | `/api/v1/matchmaking/cancel` | `challenges.join` |
| POST | `/api/v1/async-challenges` | `challenges.create` |
| GET | `/api/v1/daily-challenges` | `challenges.read.self` |
| POST | `/api/v1/daily-challenges/attempts` | `challenges.create` |

### Gamification and Notifications

| Method | Endpoint | حماية |
| --- | --- | --- |
| GET | `/api/v1/gamification/me` | `gamification.read.self` |
| GET | `/api/v1/gamification/leaderboards` | `leaderboards.read` |
| GET | `/api/v1/gamification/achievements` | `achievements.read.self` |
| GET | `/api/v1/notifications` | `notifications.read.self` |
| PATCH | `/api/v1/notifications/:id/read` | `notifications.manage.self` |
| PATCH | `/api/v1/notifications/read-all` | `notifications.manage.self` |

### Admin API

| Method | Endpoint | حماية |
| --- | --- | --- |
| POST | `/api/v1/admin/catalog/grades` | `catalog.manage` |
| PATCH | `/api/v1/admin/catalog/grades/:id` | `catalog.manage` |
| POST | `/api/v1/admin/catalog/tracks` | `catalog.manage` |
| PATCH | `/api/v1/admin/catalog/tracks/:id` | `catalog.manage` |
| POST | `/api/v1/admin/catalog/subjects` | `catalog.manage` |
| PATCH | `/api/v1/admin/catalog/subjects/:id` | `catalog.manage` |
| POST | `/api/v1/admin/catalog/units` | `catalog.manage` |
| PATCH | `/api/v1/admin/catalog/units/:id` | `catalog.manage` |
| POST | `/api/v1/admin/catalog/lessons` | `catalog.manage` |
| PATCH | `/api/v1/admin/catalog/lessons/:id` | `catalog.manage` |
| GET | `/api/v1/admin/catalog/classifications` | `catalog.classifications.review` |
| PATCH | `/api/v1/admin/catalog/classifications/:id` | `catalog.classifications.review` |
| GET | `/api/v1/admin/questions` | `content.questions.review` |
| GET | `/api/v1/admin/questions/:id` | `content.questions.review` |
| PATCH | `/api/v1/admin/questions/:id/status` | `content.questions.update` |
| GET | `/api/v1/admin/users` | `users.read` |
| GET | `/api/v1/admin/users/:id` | `users.read` |
| PATCH | `/api/v1/admin/users/:id/status` | `users.manage` |
| GET | `/api/v1/admin/audit-logs` | `audit.read` |
| GET | `/api/v1/admin/ministerial-models` | `ministerial_models.manage` |
| GET | `/api/v1/admin/ministerial-models/:modelId` | `ministerial_models.manage` |
| POST | `/api/v1/admin/ministerial-models` | `ministerial_models.manage` |
| PATCH | `/api/v1/admin/ministerial-models/:modelId` | `ministerial_models.manage` |
| PATCH | `/api/v1/admin/ministerial-models/:modelId/status` | `ministerial_models.manage` |
| POST | `/api/v1/admin/ministerial-models/:modelId/questions` | `ministerial_models.manage` |
| DELETE | `/api/v1/admin/ministerial-models/:modelId/questions/:questionId` | `ministerial_models.manage` |

## 7. Socket.IO Events

Namespace: `/challenges`.

| Event | اتجاه | حماية معمارية |
| --- | --- | --- |
| `realtime:connected` | server -> client | بعد الاتصال |
| `health:ping` | client -> server | guarded في gateway الحالي |
| `health:pong` | server -> client | رد آمن |
| `auth:whoami` | client -> server | `WsJwtAuthGuard` |
| `auth:identity` | server -> client | رد هوية محدود |
| `challenge:create` | client -> server | `WsJwtAuthGuard`, `WsPermissionsGuard`, `challenges.create` |
| `challenge:join` | client -> server | `challenges.join` |
| `challenge:leave` | client -> server | `challenges.join` |
| `challenge:ready` | client -> server | `challenges.join` |
| `challenge:start` | client -> server | `challenges.create` |
| `challenge:answer` | client -> server | `challenges.join` |
| `challenge:state` | client -> server | `challenges.read.self` |
| `challenge:invite` | client -> server | `challenges.invite` |
| `challenge:next` | client -> server | `challenges.create` |
| `matchmaking:join` | client -> server | `challenges.join` |
| `matchmaking:cancel` | client -> server | `challenges.join` |

## 8. نظام تسجيل الدخول والجلسات والصلاحيات

### المصادقة

- `AuthModule` يسجل `JwtAuthGuard` و`PermissionsGuard` كـ global guards.
- المسارات العامة تستخدم decorator `@Public`.
- كلمات المرور يتم تجزئتها باستخدام `argon2id` في `PasswordService`.
- refresh tokens يتم توليدها عشوائيًا وتخزين hash لها باستخدام HMAC.
- JWT strategy يستخرج المستخدم والصلاحيات من قاعدة البيانات.

### الجلسات

الجلسات مخزنة في جدول `user_sessions`، وتتضمن:

- `refreshTokenHash`
- `familyId`
- `expiresAt`
- `revokedAt`
- `revocationReason`
- `replacedBySessionId`
- `ipHash`
- `userAgentHash`

### الكوكيز

Refresh cookie:

- `HttpOnly`
- `Secure` حسب البيئة
- `SameSite` من الإعدادات
- path محدود على `/api/v1/auth`

### الأدوار

الأدوار المعرفة في seed:

- `student`
- `content_editor`
- `content_reviewer`
- `admin`

### الصلاحيات

أمثلة مجموعات الصلاحيات:

- auth/session permissions
- catalog permissions
- exams/profile/favorites/progress permissions
- challenges/matchmaking permissions
- gamification/leaderboards/achievements permissions
- notifications permissions
- ministerial models permissions
- admin users/audit/content permissions

## 9. أماكن رفع الملفات والاستيراد والنسخ الاحتياطي

### رفع ملفات من المستخدم

لم يظهر في البنية الحالية endpoint رفع ملفات عام أو استخدام مباشر لـ `multer` داخل كود `apps/api/src`. وجود `multer` و`busboy` في lockfile يبدو تبعية غير مباشرة من Nest/Express tooling وليس ميزة upload مستخدمة حاليًا.

### الاستيراد

يوجد script لاستيراد قاعدة قديمة:

- `infrastructure/scripts/import-legacy-db.ps1`

وملفات SQL محلية تحت:

- `data/import/third_secondary_question_bank_postgresql.sql`
- `data/import/third_secondary_question_bank_postgresql_schema.sql`
- `data/import/third_secondary_question_bank_postgresql_README.txt`

### النسخ الاحتياطي

يوجد script:

- `infrastructure/scripts/backup-db.ps1`

ويكتب إلى:

- `data/backups/postgresql/<timestamp>/question-bank.sql`
- `data/backups/postgresql/<timestamp>/question-bank.sql.sha256`

### ملفات public

المجلد العام:

- `apps/web/public`

يحتوي على SVG placeholders، PWA icons، `offline.html`، و`sw.js`. لا توجد ملفات SQL أو dumps داخل public حسب الفحص الحالي.

## 10. الخدمات الخارجية

### مستخدمة فعليًا

- PostgreSQL داخل Docker.
- Redis داخل Docker.
- Nginx في production compose.

### غير موجودة حاليًا في الكود

لم يظهر تكامل فعلي مع:

- Email/SMTP
- WhatsApp/Twilio
- Payment gateways
- S3/AWS storage
- Firebase
- Supabase
- Maps APIs
- AI APIs
- Webhooks خارجية

ملاحظة: توجد إشارات توثيقية مستقبلية للبريد/التحقق، لكنها ليست تكاملًا منفذًا حاليًا.

## 11. الملفات الحساسة والمناطق عالية الحساسية

### ملفات بيئة

- `.env` موجود محليًا ومطابق لقاعدة ignore في `.gitignore`.
- `.env.example` موجود.
- `.env.production.example` موجود.

لم يتم عرض أي قيمة سرية من `.env` في هذا التقرير.

### ملفات قاعدة بيانات ونسخ احتياطية

ملفات SQL dump موجودة محليًا:

- `data/backups/postgresql/**/question-bank.sql`
- `data/import/third_secondary_question_bank_postgresql.sql`
- `data/import/third_secondary_question_bank_postgresql_schema.sql`

حالة Git ignore:

- `.env` ignored.
- `data/backups/` ignored.
- `data/import/*.sql` ignored.

### Logs

ملفات logs موجودة:

- `data/logs/phase11-api.err.log`
- `data/logs/phase11-api.out.log`
- `data/logs/phase12-api.err.log`
- `data/logs/phase12-api.out.log`
- `data/logs/phase13-api.err.log`
- `data/logs/phase13-api.out.log`

هذه تحتاج فحص أسرار تفصيلي في المرحلة الثانية.

### مفاتيح/شهادات

مجلد SSL placeholder:

- `infrastructure/nginx/ssl/.gitkeep`

لم يظهر ملف مفتاح خاص أو شهادة فعلية في هذا المسار حسب الفحص الحالي.

## 12. إعدادات النشر والشبكات

### Docker development

- PostgreSQL منشور محليًا فقط على `127.0.0.1:15432`.
- Redis منشور محليًا فقط على `127.0.0.1:6379`.

### Docker production

في `docker-compose.production.yml`:

- Nginx ينشر 80 و443.
- Web وAPI يستخدمان `expose` داخليًا.
- PostgreSQL وRedis غير منشورين للعامة.
- توجد شبكة `internal` مع `internal: true`.

### Nginx routes

في `infrastructure/nginx/conf.d/question-bank.conf`:

- `/` -> web
- `/api/` -> api
- `/socket.io/` -> api مع WebSocket upgrade headers
- `/healthz` -> Nginx health

## 13. نقاط OWASP المرجعية لهذه المرحلة

### OWASP ASVS

المجالات ذات الصلة:

- V1 Architecture, Design and Threat Modeling
- V2 Authentication
- V3 Session Management
- V4 Access Control
- V5 Validation, Sanitization and Encoding
- V7 Error Handling and Logging
- V9 Communications
- V10 Malicious Code
- V12 Files and Resources
- V14 Configuration

### OWASP API Security Top 10

المجالات ذات الصلة:

- API1 Broken Object Level Authorization
- API2 Broken Authentication
- API3 Broken Object Property Level Authorization
- API4 Unrestricted Resource Consumption
- API5 Broken Function Level Authorization
- API6 Unrestricted Access to Sensitive Business Flows
- API8 Security Misconfiguration
- API9 Improper Inventory Management
- API10 Unsafe Consumption of APIs

## 14. ملاحظات معمارية أولية للمرحلة التالية

هذه ليست نتائج نهائية أو إصلاحات، بل نقاط يجب فحصها بعمق في المراحل التالية:

1. وجود ملفات SQL backup/import كبيرة داخل workspace، حتى لو كانت ignored، يحتاج سياسة واضحة للتخزين المحلي والنقل والحذف الآمن.
2. وجود `.env` محلي ignored جيد، لكن المرحلة الثانية يجب أن تفحص عدم تسرب أسرار في docs/logs/scripts بدون عرض القيم كاملة.
3. صفحات الإدارة محمية في الواجهة، لكن يجب تدقيق كل endpoint إداري في Backend في مرحلة الصلاحيات.
4. يوجد Swagger معطل في الإنتاج حسب bootstrap، ويجب التحقق لاحقًا من سلوك production فعليًا.
5. لا توجد upload endpoints حاليًا، لكن import/backup scripts تشكل سطح تعامل مع ملفات SQL ويجب تدقيقها لاحقًا.
6. service worker موجود ويحتاج لاحقًا فحص cache policy للتأكد من عدم تخزين بيانات حساسة.
7. logs المحلية تحتاج فحص أسرار في المرحلة الثانية.

## 15. مخرجات المرحلة الأولى

تم إنشاء هذا الملف:

```text
SECURITY_AUDIT_01_ARCHITECTURE.md
```

لم يتم تنفيذ:

- أي إصلاحات على الكود.
- أي migration.
- أي تعديل على قاعدة البيانات.
- أي اختبار تخريبي.
- أي تثبيت مكتبات جديدة.

