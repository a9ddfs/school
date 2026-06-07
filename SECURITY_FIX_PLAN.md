# خطة اصلاحات الامان

التاريخ: 2026-06-07  
النطاق: `E:\question-bank-platform`  
القاعدة: هذه خطة اصلاح فقط. لم يتم تنفيذ اي تعديل في هذه المرحلة.

## مبادئ التنفيذ

1. لا يتم تعديل قاعدة البيانات الا عند وجود migration منظمة ومراجعة.
2. لا يتم حذف dumps مباشرة من دون نقل/نسخ امن وموافقة.
3. كل اصلاح يجب ان يملك اختبارا او تحقق تشغيل واضح.
4. لا يتم كشف اسرار `.env` في logs او التقارير.
5. نفذ الاصلاحات على دفعات صغيرة، ثم شغل typecheck/build/tests بعد كل دفعة.

## المرحلة 1: تقليل خطر الملفات الحساسة

الاولوية: عالية.

المشكلة: توجد ملفات SQL dump داخل `data/import` و`data/backups/postgresql`.

الاصلاح المقترح:

| الخطوة | الاجراء |
|---|---|
| 1 | نقل backups الى مسار خارج repository مثل `E:\question-bank-secure-backups` او تخزين مشفر |
| 2 | اضافة README قصير داخل `data/backups` يوضح عدم وضع dumps داخل المشروع |
| 3 | اضافة سكربت تحقق محلي يفشل اذا وجد `*.sql` كبير داخل workspace، باستثناء مجلدات مصرح بها |
| 4 | اعتماد retention: مثلا آخر 3 نسخ محلية مشفرة فقط |
| 5 | فحص `data/logs` لعدم احتواء secrets، ثم وضع سياسة تدوير logs |

اختبار القبول:

| الفحص | المتوقع |
|---|---|
| `git status --short` | لا تظهر dumps مضافة |
| search عن `*.sql` داخل workspace | لا توجد dumps تشغيلية غير مقصودة |
| restore test من النسخة المشفرة | ينجح في بيئة محلية منفصلة |

## المرحلة 2: Health endpoints امنة

الاولوية: عالية/متوسطة.

المشكلة: health العام يرجع `environment`, `uptimeSeconds`, واحصاءات database.

الاصلاح المقترح:

| endpoint | التغيير |
|---|---|
| `GET /api/v1/health` | ابق الحالة العامة فقط: `status`, `timestamp`, وربما `services` بدون تفاصيل |
| `GET /api/v1/health/database` | اجعله admin-only او internal-only، او اخف statistics في production |
| `GET /api/v1/health/redis` | لا تعرض `response` التفصيلي في production |
| `GET /api/v1/health/realtime` | ابق العدد والحالة فقط اذا كان مطلوبا للـ monitoring |

اختبارات مطلوبة:

1. public health لا يحتوي `environment`.
2. public health لا يحتوي `uptimeSeconds`.
3. public database health في production لا يعرض counts او يحتاج auth.
4. الاستجابات لا تحتوي `DATABASE_URL`, `REDIS_URL`, او secrets.

## المرحلة 3: Docker hardening

الاولوية: متوسطة.

المشكلة: `apps/api/Dockerfile` و`apps/web/Dockerfile` لا يحددان مستخدم non-root.

الاصلاح المقترح:

| الصورة | الاجراء |
|---|---|
| API | تشغيل runtime stage بمستخدم محدود، وضبط ملكية ملفات `dist` و`node_modules` عند الحاجة |
| Web | تشغيل Next runtime بمستخدم محدود |
| Compose | لا تمنح capabilities اضافية، واضف `read_only` حيث يناسب بعد الاختبار |

اختبارات مطلوبة:

1. `docker compose -f docker-compose.production.yml build` ينجح.
2. container يعمل و`whoami` ليس root.
3. API health يعمل.
4. Web يعمل.

## المرحلة 4: تقليل بيانات Socket.IO الحساسة

الاولوية: متوسطة.

المشكلة: `auth:whoami` يرجع `sessionId`، و`realtime:connected` يرجع `userId`.

الاصلاح المقترح:

| الحدث | التغيير |
|---|---|
| `auth:whoami` | حذف `sessionId` من payload |
| `realtime:connected` | تقييم حذف `userId` او ابقائه فقط اذا تحتاجه الواجهة فعلا |
| socket logs | استمرار عدم طباعة token/handshake |

اختبارات مطلوبة:

1. socket smoke ينجح.
2. `auth:whoami` لا يحتوي `sessionId`.
3. `realtime:error` لا يعرض stack trace.

## المرحلة 5: Rate limiting وabuse controls

الاولوية: عالية قبل فتح النظام لمستخدمين حقيقيين.

المشكلة: لا يظهر rate limiting موحد لاحداث Socket.IO ولا layer Nginx rate limit.

الاصلاح المقترح:

| الطبقة | الاجراء |
|---|---|
| Auth HTTP | تأكيد حدود register/login/refresh وتغطيتها باختبارات |
| Socket.IO | اضافة rate limiter بالذاكرة اولا لكل socket/user/event |
| Redis | لاحقا استخدم Redis limiter عند تعدد instances |
| Nginx | اضافة `limit_req` للمسارات الحساسة مثل auth وsocket polling |

احداث تبدأ بها:

| الحدث | حد اولي مقترح |
|---|---|
| `health:ping` | 30/دقيقة لكل socket |
| `challenge:create` | 10/دقيقة لكل user |
| `challenge:join` | 30/دقيقة لكل user |
| `challenge:answer` | حسب عدد الاسئلة، مع منع flood |
| `matchmaking:join` | 10/دقيقة لكل user |

اختبارات مطلوبة:

1. تجاوز الحد يرجع `realtime:error` برمز امن مثل `RATE_LIMITED`.
2. لا ينقطع الاتصال بسبب payload عادي خاطئ.
3. لا تظهر اسرار في logs.

## المرحلة 6: اختبارات سباق منطق الاعمال

الاولوية: متوسطة.

المخاطر:

| الخطر | اختبار |
|---|---|
| refresh token concurrent reuse | طلبان refresh متزامنان بنفس token |
| challenge overfill | عدة مستخدمين ينضمون في وقت واحد لغرفة ممتلئة تقريبا |
| duplicate answer | ارسال اجابتين متزامنتين لنفس سؤال الاختبار والتحدي |
| finish attempt race | `finish` مع `answer` متزامنين |

معايير القبول:

1. refresh لا يصدر اكثر من جلسة صالحة غير متوقعة.
2. عدد المشاركين لا يتجاوز `maxPlayers`.
3. كل سؤال له اجابة واحدة لكل مستخدم.
4. score لا يتضاعف بسبب تكرار الطلب.

قد تحتاج هذه المرحلة الى transactions او locks او constraints اضافية، وتقرر بعد نتائج الاختبارات.

## المرحلة 7: JWT hardening

الاولوية: منخفضة/متوسطة.

المشكلة: JWT لا يظهر انه يستخدم `issuer` و`audience`.

الاصلاح المقترح:

1. اضافة `JWT_ISSUER` و`JWT_AUDIENCE` الى validation.
2. توقيع access token بهما.
3. التحقق منهما في HTTP strategy وSocketAuthService.
4. تدوير تدريجي حتى لا تكسر الجلسات الحالية في التطوير.

اختبارات مطلوبة:

1. token بدون audience مرفوض بعد تفعيل السياسة.
2. token بissuer خاطئ مرفوض.
3. login/refresh يعملان.
4. Socket auth يعمل.

## المرحلة 8: Nginx browser security headers

الاولوية: متوسطة.

الاصلاح المقترح:

| header | ملاحظة |
|---|---|
| `Strict-Transport-Security` | فقط عند HTTPS مؤكد |
| `Content-Security-Policy` | ابدأ Report-Only، ثم شدد تدريجيا |
| `Permissions-Policy` | اغلق camera/microphone/geolocation |
| `Referrer-Policy` | موجود، راجع القيمة |

اختبارات مطلوبة:

1. لا تنكسر Next.js assets.
2. WebSocket proxy يستمر بالعمل.
3. Swagger لا يكون متاحا في production.

## المرحلة 9: فصل lint عن auto-fix

الاولوية: منخفضة.

الاصلاح المقترح:

| script | المقترح |
|---|---|
| `api lint` | `eslint "{src,apps,libs,test}/**/*.ts"` |
| `api lint:fix` | `eslint "{src,apps,libs,test}/**/*.ts" --fix` |
| root `lint` | يستخدم lint read-only |

اختبار القبول:

1. `pnpm --filter api lint` لا يغير الملفات.
2. `pnpm --filter api lint:fix` يظل متاحا للاصلاح اليدوي.

## المرحلة 10: dependency audit داخل CI

الاولوية: متوسطة.

الاصلاح المقترح:

1. تشغيل `pnpm audit` داخل CI او بيئة مسموح لها بالاتصال الخارجي.
2. اضافة SCA مثل Dependabot او Renovate.
3. مراجعة تحديثات Next/Nest/Socket.IO/Redis دوريا.

ملاحظة: لم يتم تشغيل audit في هذه المرحلة بسبب قيد عدم استخدام خدمات خارجية.

## ترتيب التنفيذ المقترح

1. نقل وتأمين backups وSQL dumps.
2. تقليل health output.
3. حذف `sessionId` من Socket payload.
4. Docker non-root.
5. فصل lint عن lint:fix.
6. اضافة Socket/HTTP rate limits.
7. اختبارات race لمنطق الاعمال.
8. JWT issuer/audience.
9. Nginx CSP/HSTS/Permissions-Policy.
10. CI dependency audit.

## امر المرحلة التالية المقترح

اكتب:

```text
واصل تنفيذ اصلاحات المرحلة 1 من SECURITY_FIX_PLAN.md فقط: تأمين ملفات النسخ الاحتياطية وتقليل مخرجات health العامة، مع اختبارات، بدون migrations وبدون تعديل بيانات الأسئلة.
```
