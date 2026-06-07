# Prisma Baseline

قاعدة PostgreSQL تم استيرادها قبل إعداد Prisma. لذلك تم استخدام introspection وbaseline migration بدلاً من إنشاء الجداول من Prisma.

## الاتصال المحلي

- PostgreSQL Docker container: `question-bank-postgres`
- PostgreSQL external port: `15432`
- سبب استخدام `15432`: المنفذ `5432` مستخدم بواسطة PostgreSQL محلي على Windows.
- Redis external port: `6379`

## الخطوات المنفذة

1. تم أخذ نسخة احتياطية قبل Prisma.
2. تم تنفيذ `prisma db pull` لقراءة الجداول الموجودة.
3. تم إنشاء baseline migration باسم `0_init` من `schema.prisma`.
4. تمت مراجعة `migration.sql` وإضافة العناصر التي لا يحفظها Prisma تلقائياً.
5. تم تنفيذ `prisma migrate resolve --applied 0_init` لتعليم migration كأنه مطبق مسبقاً.
6. تم تنفيذ `prisma generate`.
7. تم التحقق من الأعداد عبر Prisma وSQL.

## عناصر أضيفت يدوياً إلى baseline

- Views:
  `questions_flat`, `ready_questions`, `manual_review_questions`, `subject_statistics`, `source_statistics`, `duplicate_question_groups`
- عمود `questions.search_vector` بصيغة `TSVECTOR GENERATED ALWAYS AS (...) STORED`

## أوامر مفيدة

```powershell
pnpm db:introspect
pnpm db:baseline:create
pnpm db:baseline:resolve
pnpm db:migrate:status
pnpm db:generate
pnpm db:prisma:verify
pnpm db:verify
pnpm db:studio
```

تحذير: لا تستخدم `prisma migrate reset` على قاعدة البيانات المستوردة.

تحذير: لا تستخدم `prisma db push` على قاعدة إنتاج أو قاعدة مستوردة تحتوي بيانات حقيقية.

لإنشاء قاعدة جديدة مستقبلاً، يمكن تشغيل migration baseline على قاعدة فارغة فقط. أما القاعدة الحالية فقد تم تعليم `0_init` عليها كـ applied دون تشغيل SQL الخاص به.
