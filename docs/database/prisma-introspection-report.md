# تقرير Prisma Introspection

وقت التنفيذ: 2026-06-02 15:12:00 +03:00

تم تنفيذ introspection باستخدام:

```powershell
pnpm --filter @question-bank/database exec prisma db pull
```

## الاتصال

- DATABASE_URL: `postgresql://question_bank_user:***@localhost:15432/question_bank?schema=public`
- PostgreSQL host port: `15432`

## الإصدارات

- prisma: `7.8.0`
- @prisma/client: `7.8.0`
- @prisma/adapter-pg: `7.8.0`
- pg: `8.21.0`

## Models المكتشفة

- `import_log`
- `metadata`
- `passages`
- `question_options`
- `questions`
- `source_sets`
- `subjects`

عدد Models: `7`

## Enums

لم يكتشف Prisma أي Enums.

## التحذيرات

Prisma أظهر تحذيراً واحداً:

- `questions.search_vector` نوعه الأصلي `tsvector` وهو غير مدعوم مباشرة في Prisma Client، وتم تمثيله كـ `Unsupported("tsvector")`.

## Views داخل PostgreSQL

- `duplicate_question_groups`
- `manual_review_questions`
- `questions_flat`
- `ready_questions`
- `source_statistics`
- `subject_statistics`

لم تظهر هذه الـ Views كـ Prisma models تلقائياً، لذلك تمت إضافتها يدوياً إلى baseline migration.

## Indexes المهمة

- `idx_questions_search_vector` باستخدام `GIN`
- `idx_questions_subject`
- `idx_questions_source_set`
- `idx_questions_type`
- `idx_questions_unit`
- `idx_questions_lesson`
- `idx_questions_review`
- `idx_questions_fingerprint`
- `idx_options_question`
- `idx_passages_source_model`

## ملاحظات baseline

تمت مراجعة baseline الناتج وإضافة SQL يدوي للحفاظ على:

- تعريفات Views الستة.
- صيغة `search_vector` كعمود PostgreSQL generated stored.
- فهرس GIN على `search_vector`.

لم يتم حذف أو تعديل بيانات الأسئلة أثناء introspection.
