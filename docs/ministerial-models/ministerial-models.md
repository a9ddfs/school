# Ministerial Models

Phase 11 adds official-style ministerial model definitions without modifying the
legacy question bank. Models reference existing classified questions through a
new join table.

## Data Model

- `MinisterialModel` stores grade, optional track, subject, title, optional
  year, optional round, optional duration, description, and status.
- `MinisterialModelQuestion` stores the ordered list of legacy question ids for
  each model.
- `ExamAttempt` has an optional `ministerialModelId` and is reused for model
  attempts.

The legacy `questions`, `question_options`, and `subjects` tables are not
edited. The model question table only references legacy question ids.

## Statuses

- `DRAFT`: editable admin draft.
- `PUBLISHED`: visible and attemptable by students.
- `ARCHIVED`: hidden from student reads.

Publishing requires at least one model question.

## Student Endpoints

- `GET /api/v1/ministerial-models`
- `GET /api/v1/ministerial-models/:modelId`
- `POST /api/v1/ministerial-models/:modelId/attempts`

Students only receive published models. Question details in model reads include
safe text/type metadata only, without correct answers or explanations. Attempts
use the existing exam engine in `EXAM` mode, so correct answers are not exposed
until the attempt is finished through the normal exam result endpoint.

## Admin Endpoints

- `GET /api/v1/admin/ministerial-models`
- `GET /api/v1/admin/ministerial-models/:modelId`
- `POST /api/v1/admin/ministerial-models`
- `PATCH /api/v1/admin/ministerial-models/:modelId`
- `PATCH /api/v1/admin/ministerial-models/:modelId/status`
- `POST /api/v1/admin/ministerial-models/:modelId/questions`
- `DELETE /api/v1/admin/ministerial-models/:modelId/questions/:questionId`

Admin writes require `ministerial_models.manage`.

## Permissions

- `ministerial_models.read`: read published models.
- `ministerial_models.take`: start model attempts.
- `ministerial_models.manage`: manage model definitions and questions.

The student role receives read and take permissions. Admin receives all
permissions through the existing all-permissions seed behavior. Content editor
and content reviewer receive manage permission for this phase.

## Verification

Run:

```powershell
pnpm db:ministerial:verify
```

The verification checks model counts, duplicate model question/order counts,
linked attempts, and the immutable legacy counts.
