# Educational Catalog

The educational catalog is a new layer beside the imported legacy question bank.
It does not replace or rewrite the legacy `subjects`, `questions`, or
`question_options` tables.

## Why A Separate Layer

The imported question bank is stable source data. Legacy `subjects` represent
the source material names as imported, and many questions do not yet have a
reviewed unit or lesson. The catalog layer allows gradual reviewable mapping
without changing question text, options, answers, search vectors, or legacy
subject ids.

## Structure

- `educational_grades`: school grades such as `ninth-grade` and
  `third-secondary`.
- `educational_tracks`: grade tracks such as `general`, `scientific`, and
  `literary`.
- `educational_subjects`: catalog subjects attached to a grade and optionally a
  track.
- `educational_units`: future subject units. No units are auto-created in this
  phase.
- `educational_lessons`: future lessons. No lessons are auto-created in this
  phase.
- `legacy_subject_mappings`: maps imported legacy subjects to catalog subjects.
- `question_classifications`: maps legacy questions to the catalog without
  modifying `questions`.
- `catalog_audit_logs`: reserved for future catalog write operations.

## Classification States

- `UNCLASSIFIED`: no reliable catalog link exists yet.
- `PARTIALLY_CLASSIFIED`: grade and subject are known, but unit or lesson still
  needs review.
- `CLASSIFIED`: reviewed classification is complete.
- `NEEDS_REVIEW`: a suggestion or imported classification needs content review.

## Classification Sources

- `MANUAL`: reviewed manually by a future content tool.
- `IMPORTED`: imported from a trusted source.
- `LEGACY_SUBJECT_MAPPING`: created from the existing legacy `subject_id`.
- `AUTOMATED_SUGGESTION`: a future suggestion only; it must remain reviewable.

## Current Seed

- Grades: `ninth-grade`, `third-secondary`.
- Tracks: `general` for ninth grade, and `general`, `scientific`, `literary`
  for third secondary.
- The five legacy subjects are mapped to third secondary, general track.
- Current questions are classified by legacy subject only. Unit and lesson stay
  empty.

## Read Endpoints

All catalog endpoints require Bearer authentication and `catalog.read`.

- `GET /api/v1/catalog/grades`
- `GET /api/v1/catalog/grades/:gradeId/tracks`
- `GET /api/v1/catalog/grades/:gradeId/subjects?trackId=...`
- `GET /api/v1/catalog/subjects/:subjectId/units`
- `GET /api/v1/catalog/units/:unitId/lessons`
- `GET /api/v1/catalog/subjects/:subjectId/statistics`
- `GET /api/v1/catalog/questions`

`GET /api/v1/catalog/questions` supports `page`, `limit`, `gradeId`,
`trackId`, `subjectId`, `unitId`, `lessonId`, `status`, `type`, and
`readyOnly`. `readyOnly=true` is the default and the limit is capped at 100.

Question responses do not expose correctness flags, correct answers, or
explanations that could reveal answers during practice.

## Future Work

- Add admin/content UI for catalog management.
- Add write endpoints with audit logging and permissions.
- Add manual unit and lesson classification review.
- Add ninth-grade question import later.
