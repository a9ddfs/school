import { prisma } from './client.js';

async function main() {
  const [
    models,
    modelQuestions,
    linkedAttempts,
    legacyQuestions,
    legacySubjects,
    legacyOptions,
    duplicateQuestions,
    duplicateOrders,
  ] = await Promise.all([
    prisma.ministerialModel.count(),
    prisma.ministerialModelQuestion.count(),
    prisma.examAttempt.count({
      where: { ministerialModelId: { not: null } },
    }),
    prisma.questions.count(),
    prisma.subjects.count(),
    prisma.question_options.count(),
    prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM (
        SELECT model_id, question_id
        FROM ministerial_model_questions
        GROUP BY model_id, question_id
        HAVING COUNT(*) > 1
      ) duplicates
    `,
    prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM (
        SELECT model_id, "order"
        FROM ministerial_model_questions
        GROUP BY model_id, "order"
        HAVING COUNT(*) > 1
      ) duplicates
    `,
  ]);

  const report = {
    models,
    modelQuestions,
    linkedAttempts,
    legacyQuestions,
    legacySubjects,
    legacyOptions,
    duplicateQuestions: Number(duplicateQuestions[0]?.count ?? 0),
    duplicateOrders: Number(duplicateOrders[0]?.count ?? 0),
  };

  if (report.legacyQuestions !== 18291) {
    throw new Error(`Unexpected questions count: ${report.legacyQuestions}`);
  }
  if (report.legacySubjects !== 5) {
    throw new Error(`Unexpected subjects count: ${report.legacySubjects}`);
  }
  if (report.legacyOptions !== 35921) {
    throw new Error(`Unexpected question options count: ${report.legacyOptions}`);
  }
  if (report.duplicateQuestions > 0 || report.duplicateOrders > 0) {
    throw new Error('Duplicate ministerial model question constraints detected.');
  }

  console.log(JSON.stringify(report, null, 2));
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
