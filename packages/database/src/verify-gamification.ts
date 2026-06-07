import { prisma } from "./client.js";

async function main() {
  const [
    pointsTransactions,
    pointsBalances,
    achievements,
    userAchievements,
    leaderboardSnapshots,
    legacyQuestions,
    legacySubjects,
    legacyOptions,
  ] = await Promise.all([
    prisma.pointsTransaction.count(),
    prisma.studentPointsBalance.count(),
    prisma.achievement.count(),
    prisma.userAchievement.count(),
    prisma.leaderboardSnapshot.count(),
    prisma.questions.count(),
    prisma.subjects.count(),
    prisma.question_options.count(),
  ]);

  const report = {
    pointsTransactions,
    pointsBalances,
    achievements,
    userAchievements,
    leaderboardSnapshots,
    legacyQuestions,
    legacySubjects,
    legacyOptions,
  };

  if (legacyQuestions !== 18291) {
    throw new Error(`Unexpected questions count: ${legacyQuestions}`);
  }
  if (legacySubjects !== 5) {
    throw new Error(`Unexpected subjects count: ${legacySubjects}`);
  }
  if (legacyOptions !== 35921) {
    throw new Error(`Unexpected question options count: ${legacyOptions}`);
  }

  console.log(JSON.stringify(report, null, 2));
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
