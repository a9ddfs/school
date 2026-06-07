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
    attempts,
    attemptQuestions,
    studentAnswers,
    wrongAnswers,
    activeWrongAnswers,
    masteredWrongAnswers,
    auditLogs,
    oldQuestions,
    duplicateAttemptQuestions,
    duplicateStudentAnswers,
    orphanOptions
  ] = await Promise.all([
    prisma.examAttempt.count(),
    prisma.examAttemptQuestion.count(),
    prisma.studentAnswer.count(),
    prisma.studentWrongAnswer.count(),
    prisma.studentWrongAnswer.count({ where: { status: 'ACTIVE' } }),
    prisma.studentWrongAnswer.count({ where: { status: 'MASTERED' } }),
    prisma.examAttemptAuditLog.count(),
    prisma.questions.count(),
    countRaw(Prisma.sql`
      SELECT COUNT(*)::bigint AS count
      FROM (
        SELECT attempt_id, question_id, COUNT(*)
        FROM exam_attempt_questions
        GROUP BY attempt_id, question_id
        HAVING COUNT(*) > 1
      ) duplicates
    `),
    countRaw(Prisma.sql`
      SELECT COUNT(*)::bigint AS count
      FROM (
        SELECT attempt_question_id, COUNT(*)
        FROM student_answers
        GROUP BY attempt_question_id
        HAVING COUNT(*) > 1
      ) duplicates
    `),
    countRaw(Prisma.sql`
      SELECT COUNT(*)::bigint AS count
      FROM student_answers sa
      JOIN question_options qo ON qo.id = sa.selected_option_id
      WHERE qo.question_id <> sa.question_id
    `)
  ]);

  console.log(
    JSON.stringify(
      {
        attempts,
        attemptQuestions,
        studentAnswers,
        wrongAnswers,
        wrongAnswersByStatus: {
          ACTIVE: activeWrongAnswers,
          MASTERED: masteredWrongAnswers
        },
        auditLogs,
        oldQuestions,
        duplicateAttemptQuestions,
        duplicateStudentAnswers,
        selectedOptionsOutsideQuestion: orphanOptions
      },
      null,
      2
    )
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
