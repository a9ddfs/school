# Educational Catalog Migration

- Migration: `20260604073000_educational_catalog`
- Verification script:
  `infrastructure/scripts/verify-educational-catalog-migration.ps1`
- Deploy result: applied successfully with `pnpm db:migrate:deploy`.

## New Enums

- `CatalogStatus`
- `ClassificationStatus`
- `ClassificationSource`

## New Tables

- `educational_grades`
- `educational_tracks`
- `educational_subjects`
- `educational_units`
- `educational_lessons`
- `legacy_subject_mappings`
- `question_classifications`
- `catalog_audit_logs`

## Safety Review

The migration verification script passed. The migration does not contain
destructive operations such as `DROP`, `TRUNCATE`, `DELETE`, or updates to
legacy question tables. It does not alter legacy `questions`,
`question_options`, `subjects`, views, search vectors, or GIN indexes.

## Counts

Before and after migration, legacy counts stayed unchanged:

- questions: 18,291
- legacy subjects: 5
- question options: 35,921
- ready questions: 15,675
- manual review questions: 2,616

Catalog data after seed and classification:

- grades: 2
- tracks: 4
- educational subjects: 5
- legacy subject mappings: 5
- units: 0
- lessons: 0
- question classifications: 18,291
- partially classified: 18,291
- unclassified: 0
- classified: 0
- needs review: 0

The legacy tables remain the source of imported question text, options, and
answers. Catalog classification is stored in new side tables only.
