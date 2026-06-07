import {
  ClassificationSource,
  ClassificationStatus,
  prisma
} from './index.js';

const BATCH_SIZE = 1000;

async function main() {
  const grade = await prisma.educationalGrade.findUniqueOrThrow({
    where: { slug: 'third-secondary' }
  });
  const track = await prisma.educationalTrack.findUniqueOrThrow({
    where: {
      gradeId_slug: {
        gradeId: grade.id,
        slug: 'general'
      }
    }
  });
  const mappings = await prisma.legacySubjectMapping.findMany();
  const subjectByLegacyId = new Map(
    mappings.map((mapping) => [
      mapping.legacySubjectId.toString(),
      mapping.educationalSubjectId
    ])
  );

  let processed = 0;
  let created = 0;
  let skippedExisting = 0;
  let skippedManual = 0;
  let missingMappings = 0;
  let cursor: bigint | undefined;

  while (true) {
    const questions = await prisma.questions.findMany({
      take: BATCH_SIZE,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: { id: 'asc' },
      select: {
        id: true,
        subject_id: true
      }
    });

    if (questions.length === 0) {
      break;
    }

    const questionIds = questions.map((question) => question.id);
    const existingClassifications =
      await prisma.questionClassification.findMany({
        where: {
          questionId: { in: questionIds },
          OR: [
            { source: ClassificationSource.MANUAL },
            { source: ClassificationSource.LEGACY_SUBJECT_MAPPING }
          ]
        },
        select: {
          questionId: true,
          source: true
        }
      });
    const manualQuestionIds = new Set(
      existingClassifications
        .filter(
          (classification) =>
            classification.source === ClassificationSource.MANUAL
        )
        .map((classification) => classification.questionId.toString())
    );
    const legacyQuestionIds = new Set(
      existingClassifications
        .filter(
          (classification) =>
            classification.source ===
            ClassificationSource.LEGACY_SUBJECT_MAPPING
        )
        .map((classification) => classification.questionId.toString())
    );

    const data = [];

    for (const question of questions) {
      const questionKey = question.id.toString();

      if (manualQuestionIds.has(questionKey)) {
        skippedManual += 1;
        continue;
      }

      if (legacyQuestionIds.has(questionKey)) {
        skippedExisting += 1;
        continue;
      }

      const educationalSubjectId = subjectByLegacyId.get(
        question.subject_id.toString()
      );

      if (!educationalSubjectId) {
        missingMappings += 1;
        continue;
      }

      data.push({
        questionId: question.id,
        gradeId: grade.id,
        trackId: track.id,
        subjectId: educationalSubjectId,
        unitId: null,
        lessonId: null,
        status: ClassificationStatus.PARTIALLY_CLASSIFIED,
        source: ClassificationSource.LEGACY_SUBJECT_MAPPING,
        isPrimary: true,
        notes:
          'Imported from legacy subject mapping; unit and lesson require review.'
      });
    }

    if (data.length > 0) {
      const result = await prisma.questionClassification.createMany({
        data,
        skipDuplicates: true
      });
      created += result.count;
    }

    processed += questions.length;
    cursor = questions[questions.length - 1]?.id;
    console.log(`Processed ${processed} legacy questions.`);
  }

  console.log('Legacy question classification completed.');
  console.log(`Questions processed: ${processed}`);
  console.log(`Classifications created: ${created}`);
  console.log(`Skipped existing legacy classifications: ${skippedExisting}`);
  console.log(`Skipped manual classifications: ${skippedManual}`);
  console.log(`Questions missing legacy subject mapping: ${missingMappings}`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
