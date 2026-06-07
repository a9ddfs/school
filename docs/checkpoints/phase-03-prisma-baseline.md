# Phase 03 - Prisma Baseline

وقت التنفيذ: 2026-06-02 15:19:48 +03:00

## الإصدارات

- prisma: `7.8.0`
- @prisma/client: `7.8.0`
- @prisma/adapter-pg: `7.8.0`
- pg: `8.21.0`
- typescript: `6.0.3`
- tsx: `4.22.4`

## الملفات الجديدة

- `packages/database/package.json`
- `packages/database/tsconfig.json`
- `packages/database/prisma.config.ts`
- `packages/database/prisma/schema.prisma`
- `packages/database/prisma/migrations/0_init/migration.sql`
- `packages/database/src/client.ts`
- `packages/database/src/index.ts`
- `packages/database/src/verify-prisma.ts`
- `infrastructure/scripts/create-prisma-baseline.ps1`
- `docs/database/pre-prisma-backup.md`
- `docs/database/prisma-introspection-report.md`
- `docs/database/prisma-baseline.md`
- `docs/checkpoints/phase-03-prisma-baseline.md`

## الملفات المعدلة

- `package.json`
- `pnpm-lock.yaml`
- `infrastructure/scripts/backup-db.ps1`

## النسخة الاحتياطية

- المسار: `data/backups/postgresql/20260602-145939/question-bank.sql`
- الحجم: `31,643,023` bytes
- checksum: `982D980F26D94F0408C6B1D8FFE006CC19289192FB0CC6A1DF291248BD14AD30`
- النتيجة: ناجحة

## introspection

- الأمر: `pnpm --filter @question-bank/database exec prisma db pull`
- النتيجة: ناجحة
- Models المكتشفة: `7`
- Enums المكتشفة: `0`
- Models: `import_log`, `metadata`, `passages`, `question_options`, `questions`, `source_sets`, `subjects`

## التحذيرات

- `questions.search_vector` نوعه `tsvector` وتم تمثيله في Prisma كـ `Unsupported("tsvector")`.
- pnpm طلب الموافقة على build scripts، وتم تشغيل `pnpm approve-builds --all`.
- تم تنظيف ملفات pnpm مؤقتة صفرية باسم `_tmp_*` بعد أن سببت أخطاء EPERM.

## baseline

- migration: `0_init`
- create: ناجح بعد تحديث خيار Prisma 7 من `--to-schema-datamodel` إلى `--to-schema`
- resolve: ناجح
- migrate status: `Database schema is up to date`

## العناصر اليدوية في baseline SQL

- تعريفات Views الستة.
- صيغة `questions.search_vector` كـ `TSVECTOR GENERATED ALWAYS AS (...) STORED`.

## الفحوصات

- `prisma validate`: ناجح
- `prisma generate`: ناجح
- `pnpm --filter @question-bank/database typecheck`: ناجح
- `pnpm db:prisma:verify`: ناجح
- `pnpm db:verify`: ناجح

## مقارنة البيانات

قبل Prisma:

- questions: `18291`
- subjects: `5`
- question_options: `35921`
- base tables: `7`
- views: `6`
- indexes: `21`

بعد Prisma:

- questions: `18291`
- subjects: `5`
- question_options: `35921`
- base tables: `8`
- views: `6`
- indexes: `22`

الزيادة المسموحة:

- جدول `_prisma_migrations`
- فهرس Prisma الخاص بالمفتاح الأساسي لهذا الجدول

لم يتم حذف أو تعديل أو إعادة استيراد بيانات الأسئلة.

## الأمر المطلوب للمرحلة التالية

اكتب:

```text
واصل
```
