import { Prisma, prisma } from './index.js';

interface CountRow {
  count: bigint;
}

async function countRaw(query: Prisma.Sql) {
  const rows = await prisma.$queryRaw<CountRow[]>(query);
  return Number(rows[0]?.count ?? 0n);
}

async function main() {
  const [
    grades,
    tracks,
    educationalSubjects,
    legacySubjectMappings,
    units,
    lessons,
    questionClassifications,
    legacyQuestions,
    primaryClassifiedQuestions,
    unclassifiedQuestions,
    unusedMappings,
    crossSubjectUnits,
    crossUnitLessons,
    unexpectedDuplicates,
    statuses
  ] = await Promise.all([
    prisma.educationalGrade.count(),
    prisma.educationalTrack.count(),
    prisma.educationalSubject.count(),
    prisma.legacySubjectMapping.count(),
    prisma.educationalUnit.count(),
    prisma.educationalLesson.count(),
    prisma.questionClassification.count(),
    prisma.questions.count(),
    countRaw(Prisma.sql`
      SELECT COUNT(DISTINCT question_id)::bigint AS count
      FROM question_classifications
      WHERE is_primary = true
    `),
    countRaw(Prisma.sql`
      SELECT COUNT(*)::bigint AS count
      FROM questions q
      WHERE NOT EXISTS (
        SELECT 1
        FROM question_classifications qc
        WHERE qc.question_id = q.id
      )
    `),
    countRaw(Prisma.sql`
      SELECT COUNT(*)::bigint AS count
      FROM legacy_subject_mappings lsm
      WHERE NOT EXISTS (
        SELECT 1
        FROM question_classifications qc
        WHERE qc.subject_id = lsm.educational_subject_id
      )
    `),
    countRaw(Prisma.sql`
      SELECT COUNT(*)::bigint AS count
      FROM question_classifications qc
      JOIN educational_units eu ON eu.id = qc.unit_id
      WHERE qc.unit_id IS NOT NULL
        AND eu.subject_id <> qc.subject_id
    `),
    countRaw(Prisma.sql`
      SELECT COUNT(*)::bigint AS count
      FROM question_classifications qc
      JOIN educational_lessons el ON el.id = qc.lesson_id
      WHERE qc.lesson_id IS NOT NULL
        AND el.unit_id <> qc.unit_id
    `),
    countRaw(Prisma.sql`
      SELECT COUNT(*)::bigint AS count
      FROM (
        SELECT question_id, subject_id, unit_id, lesson_id, COUNT(*)
        FROM question_classifications
        GROUP BY question_id, subject_id, unit_id, lesson_id
        HAVING COUNT(*) > 1
      ) duplicates
    `),
    prisma.questionClassification.groupBy({
      by: ['status'],
      _count: { _all: true }
    })
  ]);

  const statusCounts = Object.fromEntries(
    statuses.map((status) => [status.status, status._count._all])
  );

  const report = {
    grades,
    tracks,
    educationalSubjects,
    legacySubjectMappings,
    units,
    lessons,
    questionClassifications,
    classificationsByStatus: {
      UNCLASSIFIED: statusCounts.UNCLASSIFIED ?? 0,
      PARTIALLY_CLASSIFIED: statusCounts.PARTIALLY_CLASSIFIED ?? 0,
      CLASSIFIED: statusCounts.CLASSIFIED ?? 0,
      NEEDS_REVIEW: statusCounts.NEEDS_REVIEW ?? 0
    },
    legacyQuestions,
    primaryClassifiedQuestions,
    unclassifiedQuestions,
    unusedMappings,
    crossSubjectUnits,
    crossUnitLessons,
    unexpectedDuplicates
  };

  console.log(JSON.stringify(report, null, 2));
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
