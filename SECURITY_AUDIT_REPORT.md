# تقرير التدقيق الامني الشامل

التاريخ: 2026-06-07  
النطاق: `E:\question-bank-platform`  
المرحلة: تدقيق امني فقط، بدون تعديل كود التطبيق، وبدون migrations، وبدون تثبيت حزم.

## ملخص تنفيذي

تمت مراجعة البنية السابقة في `SECURITY_AUDIT_01_ARCHITECTURE.md` ثم فحص كود API وواجهة Next.js وملفات Docker/Nginx وملفات البيئة والتخزين المحلي. النتيجة العامة: توجد طبقة اساس جيدة للمصادقة والصلاحيات، خصوصا Global Guards في HTTP، وحراس Socket.IO، وValidationPipe، وHelmet، وفصل Redis العام عن Redis Streams Adapter.

لكن توجد مخاطر مؤكدة في بيئة التشغيل والنشر، ابرزها وجود نسخ SQL احتياطية واستيرادية داخل مجلد المشروع المحلي، وتشغيل صور Docker كمستخدم root، وبعض تسريب معلومات تشغيلية من health endpoints العامة. كما توجد مخاطر منطق اعمال تحتاج اختبارا يدويا متزامنا، خصوصا ازدحام غرف التحديات، وتزامن refresh token، ومعدلات احداث Socket.IO.

لم يتم كشف اي سر كامل في هذا التقرير. تم التعامل مع `.env` كملف حساس ولم يتم طباعته.

## ادلة وقيود الفحص

تمت قراءة الملفات التالية ضمنيا او مباشرة: `package.json`, `apps/api/package.json`, `apps/api/src/bootstrap.ts`, وحدات `auth`, `realtime`, `health`, `exams`, `challenges`, `notifications`, `favorites`, `packages/validation/src/env.ts`, ملفات Docker وNginx وملفات الواجهة.

فحوصات محلية نفذت:

| الفحص | النتيجة |
|---|---|
| `pnpm --filter api typecheck` | نجح |
| `pnpm --filter web typecheck` | نجح |
| `pnpm --filter api build` | نجح |
| `pnpm --filter api test` داخل sandbox | فشل بسبب `spawn EPERM` من Jest worker |
| `pnpm --filter api test` خارج sandbox | فشل في اختبارات catalog بسبب عدم اتصال PostgreSQL الحقيقي |
| `docker compose ps` | فشل لان Docker Desktop/daemon غير متاح |
| `docker exec question-bank-postgres pg_isready ...` | فشل لنفس سبب Docker |
| `docker exec question-bank-redis redis-cli ping` | فشل لنفس سبب Docker |

لم يتم تشغيل `pnpm audit` لان الفحص يحتاج اتصالا خارجيا بسجل الحزم، وطلب المرحلة يقيد الفحص الى ادوات محلية وعدم ارسال كود/ملفات لخدمات خارجية. لم يتم تشغيل `pnpm lint` لان سكربت API يحتوي `--fix` وقد يغير ملفات المصدر.

## نقاط قوة مؤكدة

| المجال | الدليل | التقييم |
|---|---|---|
| CORS ليس wildcard | `apps/api/src/bootstrap.ts` يستخدم `CORS_ORIGIN` مع `credentials: true` | جيد |
| Swagger غير مفعل في production | `apps/api/src/bootstrap.ts` يربط Swagger فقط عندما `NODE_ENV !== 'production'` | جيد |
| تحقق DTO عام | `ValidationPipe` مع `whitelist` و`forbidNonWhitelisted` و`transform` | جيد |
| حماية HTTP افتراضيا | `AuthModule` يضيف `JwtAuthGuard` و`PermissionsGuard` كـ global guards | جيد |
| كلمات المرور | `PasswordService` يستخدم Argon2id | جيد |
| refresh tokens | `TokenService` يولد tokens عشوائية ويخزن hash فقط | جيد |
| refresh cookie | HttpOnly وSecure في production حسب validation | جيد |
| Socket.IO auth | `SocketAuthService` يتحقق من JWT والجلسة النشطة عند الاتصال وعند الحدث | جيد |
| Socket.IO permissions | `WsPermissionsGuard` مع `@WsPermissions` على احداث التحديات والمطابقة | جيد |
| Service worker | `apps/web/public/sw.js` يستثني `/api`, `/socket.io`, وطلبات Authorization | جيد |
| ملفات حساسة من Git/Docker | `.gitignore` و`.dockerignore` يستثنيان `.env`, backups, import SQL | جيد، مع بقاء خطر التخزين المحلي |

## ثغرات ومخاطر مؤكدة

### 1. نسخ SQL احتياطية واستيرادية محلية داخل المشروع

الشدة: عالية في حال مشاركة الجهاز او رفع المجلد كاملا، ومتوسطة في بيئة تطوير فردية.

الدليل:

| المسار | الملاحظة |
|---|---|
| `data/import/third_secondary_question_bank_postgresql.sql` | ملف SQL بحجم يقارب 31MB |
| `data/import/third_secondary_question_bank_postgresql_schema.sql` | مخطط قاعدة البيانات |
| `data/backups/postgresql/*/question-bank.sql` | 11 نسخة SQL احتياطية تقريبا، احجامها 31-37MB |
| `.gitignore` | يستثني `data/backups/` و`data/import/*.sql` |
| `.dockerignore` | يستثني `data/backups` وملفات `.env` |

الاثر: حتى مع كون الملفات مستثناة من Git/Docker، وجود dump كامل داخل workspace يزيد خطر النسخ العرضي، الوصول المحلي غير المصرح، او رفع مجلد المشروع الى خدمة خارجية.

التوصية: نقل النسخ الى مسار خارج repository، تشفير backups at-rest، تحديد retention، والتحقق دوريا من عدم وجود dumps في workspace.

### 2. صور Docker تعمل افتراضيا كمستخدم root

الشدة: متوسطة.

الدليل:

| الملف | الدليل |
|---|---|
| `apps/api/Dockerfile` | يحتوي `FROM node:22-alpine` و`CMD` ولا يحتوي `USER` |
| `apps/web/Dockerfile` | يحتوي `FROM node:22-alpine` و`CMD` ولا يحتوي `USER` |

الاثر: في حال اختراق العملية داخل الحاوية، تزيد صلاحيات المهاجم داخل container مقارنة بتشغيل non-root.

التوصية: انشاء مستخدم محدود او استخدام مستخدم `node`، وضبط ملكية الملفات اللازمة فقط.

### 3. Health endpoints عامة وتكشف معلومات تشغيلية

الشدة: منخفضة الى متوسطة حسب بيئة النشر.

الدليل:

| الملف | السلوك |
|---|---|
| `apps/api/src/modules/health/health.controller.ts` | `@Public()` على controller |
| `apps/api/src/modules/health/health.service.ts` | `getHealth()` يرجع `uptimeSeconds` و`environment` وحالة services |
| `apps/api/src/modules/health/health.service.ts` | `getDatabaseHealth()` يرجع statistics عندما DB up |

الاثر: لا يكشف اسرارا مباشرة، لكنه يعطي مهاجما معلومات عن البيئة، مدة التشغيل، وحالة المكونات. endpoint قاعدة البيانات يكشف اعدادا احصائية عن المحتوى.

التوصية: جعل health العام minimal، وحصر التفاصيل خلف صلاحية ادارية او شبكة داخلية.

### 4. Socket event `auth:whoami` يعيد معرف الجلسة والصلاحيات للعميل

الشدة: منخفضة الى متوسطة.

الدليل:

| الملف | السلوك |
|---|---|
| `apps/api/src/modules/realtime/realtime.gateway.ts` | حدث `auth:whoami` يرجع `roles`, `permissions`, و`sessionId` |
| `apps/api/src/modules/realtime/realtime.gateway.ts` | `realtime:connected` يرجع `userId` |

الاثر: الحدث محمي بالمصادقة، لكن ارجاع `sessionId` الى الواجهة ليس ضروريا غالبا ويزيد سطح المعلومات في حال XSS او logging في العميل. ارجاع الصلاحيات قد يكون مقبولا للواجهة، لكنه ينبغي ان يكون قرارا واعيا.

التوصية: حذف `sessionId` من payload المرسل للعميل، ومراجعة الحاجة الى الصلاحيات كاملة في Socket.

### 5. Nginx ينقصه بعض رؤوس الحماية وسياسات الحد من المعدل

الشدة: متوسطة كتحسين نشر.

الدليل:

| الملف | الموجود | الناقص المؤكد |
|---|---|---|
| `infrastructure/nginx/conf.d/question-bank.conf` | `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` | لا يوجد `Content-Security-Policy`, `Strict-Transport-Security`, `Permissions-Policy`, ولا `limit_req` |
| `infrastructure/nginx/nginx.conf` | `server_tokens off` | جيد |

الاثر: تقليل دفاعات المتصفح ضد XSS/Clickjacking المتقدم، وعدم وجود طبقة rate limiting عند الحافة.

التوصية: اضافة CSP تدريجية، HSTS عند HTTPS الحقيقي، Permissions-Policy، وrate limits للمسارات الحساسة.

### 6. سكربت lint للـ API يعدل الملفات تلقائيا

الشدة: منخفضة كخطر تشغيل في التدقيق وCI.

الدليل: `apps/api/package.json` يحتوي `"lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix"`.

الاثر: تشغيل lint في سياق تدقيق او CI قد يغير ملفات المصدر، ما يصعب فصل التحقق عن الاصلاح.

التوصية: فصل `lint` عن `lint:fix` وجعل `lint` قراءة فقط.

## مخاطر محتملة تحتاج تحقق يدوي

### 1. سباق تزامن في refresh token rotation

الشدة المحتملة: متوسطة.

الدليل: `AuthService.refresh()` ينشئ جلسة بديلة ثم يحدث الجلسة القديمة الى `ROTATED`. هذا جيد وظيفيا، لكن لم يظهر قفل/transaction حول العملية كاملة.

سيناريو التحقق: ارسال طلبين refresh متزامنين بنفس refresh token وقياس هل يتم اصدار اكثر من access token صالح قبل تدوير الجلسة القديمة.

### 2. ازدحام غرف التحديات عند join المتزامن

الشدة المحتملة: متوسطة.

الدليل: `ChallengesService.join()` يفحص عدد المشاركين ثم ينشئ participant. يوجد `@@unique([challengeId, userId])` يمنع تكرار نفس المستخدم، لكن لا يوجد قيد DB مباشر يمنع تجاوز `maxPlayers` عند انضمام عدة مستخدمين في نفس اللحظة.

سيناريو التحقق: فتح challenge بسعة 2، ثم ارسال عدة join متزامنة من مستخدمين مختلفين.

### 3. انتهاء وقت السؤال في التحدي يعتمد على وقت الخادم عند ارسال الاجابة فقط

الشدة المحتملة: منخفضة الى متوسطة.

الدليل: `ChallengesService.answer()` يرفض الاجابة اذا `expiresAt < new Date()`. هذا صحيح كبداية، لكنه يحتاج اختبار حدود زمنية حول اللحظة النهائية وحالات latency.

سيناريو التحقق: ارسال اجابات حول وقت الانتهاء، وتقييم العدالة والاتساق بين اللاعبين.

### 4. احداث Socket.IO قد تحتاج حدود معدل وحجم payload

الشدة المحتملة: متوسطة.

الدليل: توجد DTO validation لبعض الاحداث، لكن لم يظهر rate limiting موحد لاحداث Socket.IO. الاحداث مثل `challenge:create`, `matchmaking:join`, `health:ping` يمكن استدعاؤها كثيرا من عميل مصادق.

سيناريو التحقق: اختبار load محلي موجه للـ namespace `/challenges` ومراقبة CPU/Redis/Postgres.

### 5. JWT لا يستخدم issuer/audience

الشدة المحتملة: منخفضة الى متوسطة.

الدليل: توقيع access token والتحقق منه يستخدمان `JWT_ACCESS_SECRET` و`expiresIn` فقط، ولم يظهر `issuer` او `audience`.

الاثر: في نظام احادي قد يكون مقبولا، لكن عند تعدد الخدمات يفضل تضييق نطاق قبول التوكن.

### 6. `inviteCode()` في التحديات يستخدم `Math.random()`

الشدة المحتملة: منخفضة حاليا، وترتفع اذا اصبح invite code طريقا مباشرا للانضمام.

الدليل: `ChallengesService` يحتوي `inviteCode()` مبنيا على `Math.random().toString(36)`.

الاثر: `Math.random()` ليس مولدا عشوائيا امنيا. لا يوجد دليل كاف في الفحص الحالي على endpoint عام يقبل invite code مباشرة، لذلك يصنف كخطر مستقبلي/محتمل.

## مصفوفة HTTP API

كل المسارات تحت prefix المتوقع `/api/v1`.

| المجال | المسارات | الحماية المرصودة | ملاحظات |
|---|---|---|---|
| Health | `GET /health`, `/health/database`, `/health/redis`, `/health/realtime` | Public | يكشف معلومات تشغيلية واحصاءات محتوى |
| Auth | `POST /auth/register`, `/login`, `/refresh` | Public | يوجد rate limit وخدمات audit حسب الكود |
| Auth sessions | `POST /auth/logout`, `/logout-all`, `GET /auth/me`, `GET /auth/sessions`, `DELETE /auth/sessions/:sessionId` | JWT + permissions جزئيا | ملكية session تتحقق في الخدمة |
| Catalog | `GET /catalog/*` | `catalog.read` | لا يعلن حقول الاجابة في الاختبارات حسب الكود، لكن فشل test بسبب DB غير متاح |
| Exams | attempts, answers, finish, result, history, wrong-answers, statistics | `exams.*`, `wrong_answers.read.self` | ملكية attempt تتحقق عبر userId |
| Profile | `GET/PATCH /profile/me` | self permissions | ملكية ذاتية |
| Favorites | list/add/update/delete | self permissions | يستخدم `userId_questionId` |
| Progress | overview/subjects/daily/streak | `progress.read.self` | ذاتي |
| Ministerial models | list/detail/attempts | permissions | يقرأ published فقط في الخدمة عند attempt |
| Challenges HTTP | create/history/get/invite/cancel | `challenges.*` | فحص الملكية موجود، مع مخاطر تزامن join عبر Socket/HTTP |
| Matchmaking/Daily | matchmaking join/cancel, async/daily challenges | `challenges.*` | يحتاج اختبار load ومنع abuse |
| Gamification | me/leaderboards/achievements | permissions | leaderboards قراءة عامة للمصرح |
| Notifications | list/read/read-all | self permissions | ملكية notification تتحقق |
| Admin catalog | create/update catalog/classifications | `catalog.manage`, review permissions | اداري |
| Admin questions | review/detail/status | content permissions | اداري |
| Admin users | list/detail/status | `users.read`, `users.manage` | اداري |
| Admin audit | audit logs | `audit.read` | اداري حساس |
| Admin ministerial | manage models/questions | `ministerial_models.manage` | اداري |

## مصفوفة Socket.IO

Namespace: `/challenges`.

| الحدث | الحماية | ملاحظات امنية |
|---|---|---|
| connection | middleware token auth | يفشل الاتصال عند غياب token |
| `realtime:connected` | بعد اتصال مصادق | يرجع `socketId`, `userId`, namespace |
| `health:ping` | `WsJwtAuthGuard` | يحتاج rate limiting عند الانتاج |
| `auth:whoami` | `WsJwtAuthGuard` | يرجع `sessionId`; يفضل حذفه |
| `challenge:create` | JWT + `challenges.create` | ينشئ تحديا؛ يحتاج حدود معدل |
| `challenge:join` | JWT + `challenges.join` | خطر overfill متزامن محتمل |
| `challenge:leave` | JWT + `challenges.join` | جيد مبدئيا |
| `challenge:ready` | JWT + `challenges.join` | جيد مبدئيا |
| `challenge:start` | JWT + `challenges.create` + ownership في الخدمة | جيد مبدئيا |
| `challenge:answer` | JWT + `challenges.join` + membership في الخدمة | يوجد unique للاجابة لكل سؤال/مستخدم |
| `challenge:state` | JWT + `challenges.read.self` + visibility في الخدمة | جيد مبدئيا |
| `challenge:invite` | JWT + `challenges.invite` + ownership في الخدمة | جيد مبدئيا |
| `challenge:next` | JWT + `challenges.create` | غير متاح ويرجع خطأ آمن |
| `matchmaking:join` | JWT + `challenges.join` | يحتاج rate limiting |
| `matchmaking:cancel` | JWT + `challenges.join` | يحتاج اختبار حالات تكرار |

## مراجعة الاسرار والملفات الحساسة

| العنصر | النتيجة |
|---|---|
| `.env` | موجود محليا ومهمل من Git. لم تتم طباعته |
| `.env.example` | مسموح في Git |
| `.env.production.example` | مستثنى من `.dockerignore` كقالب |
| SQL dumps | موجودة محليا ومهملة من Git، لكنها تبقى خطرا محليا |
| logs | توجد `data/logs/*` وتحتاج سياسة retention وفحص عدم احتوائها اسرارا |
| public assets | لم تظهر dumps تحت `apps/web/public` |

## مراجعة الواجهة والـ Service Worker

| المجال | النتيجة |
|---|---|
| تخزين access token | في React state داخل `AuthProvider`، وليس في localStorage حسب الفحص |
| refresh cookie | يعتمد على HttpOnly cookie من API |
| API client | يستخدم `credentials: "include"` وAuthorization عند وجود access token |
| Service worker | لا cache لـ `/api` او `/socket.io` او Authorization |
| صفحات Admin | موجودة في Next.js، لكن الحماية الحقيقية يجب ان تبقى في API، وهي موجودة عبر permissions |

ملاحظة: بعض النصوص العربية في ملفات الواجهة ظهرت mojibake عند القراءة من PowerShell، وهذا يبدو مشكلة ترميز/عرض او محتوى نصي، وليس ثغرة امنية مباشرة.

## مراجعة Docker وNginx

| العنصر | النتيجة |
|---|---|
| docker-compose dev | Postgres/Redis مربوطان على `127.0.0.1`، جيد للتطوير |
| docker-compose production | ينشر Nginx فقط، وPostgres/Redis داخليان |
| Dockerfiles | لا يوجد `USER` non-root |
| Nginx WebSocket | يحتوي `proxy_set_header Upgrade` |
| Nginx headers | اساسيات موجودة، لكن CSP/HSTS/Permissions-Policy/rate limit غير موجودة |

## مراجعة الاعتمادات

لم يتم تشغيل audit شبكي. من `apps/api/package.json` تظهر حزم رئيسية حديثة نسبيا: NestJS 11، Socket.IO 4.8، Prisma adapter، Redis 6، ioredis 5، helmet 8، argon2 0.44. يجب تشغيل `pnpm audit` واداة SCA داخل بيئة CI مسموح لها بالاتصال الخارجي.

## نتيجة نهائية

لا توجد في الفحص الحالي ثغرة مؤكدة تسمح مباشرة بتجاوز المصادقة او قراءة بيانات طالب آخر من خلال المسارات التي تمت مراجعتها؛ توجد ضوابط ملكية واضحة في الاختبارات، المفضلة، الاشعارات، والتحديات.

الاولوية العملية الان:

1. معالجة النسخ SQL المحلية وسياسة backups.
2. تقليل معلومات health العامة.
3. تشغيل containers كمستخدم non-root.
4. حذف `sessionId` من `auth:whoami`.
5. اضافة rate limiting لاحداث Socket.IO وNginx.
6. اختبار سباقات refresh/join والاجابات المتزامنة.

المرحلة التالية يجب ان تكون اصلاحات امنية صغيرة ومحددة، مع اختبارات، وليس اعادة هيكلة شاملة.
