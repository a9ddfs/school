import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDirectory = path.resolve(__dirname, '..', '..', '..');

loadEnv({ path: path.join(rootDirectory, '.env') });

const expected = {
  questions: 18291,
  subjects: 5,
  questionOptions: 35921
};

let prismaClient: Awaited<ReturnType<typeof loadPrismaClient>> | undefined;

async function loadPrismaClient() {
  const { prisma } = await import('./client.js');
  return prisma;
}

async function main() {
  const prisma = await loadPrismaClient();
  prismaClient = prisma;
  const [questions, subjects, questionOptions] = await Promise.all([
    prisma.questions.count(),
    prisma.subjects.count(),
    prisma.question_options.count()
  ]);

  const results = {
    questions,
    subjects,
    question_options: questionOptions
  };

  console.log(JSON.stringify(results, null, 2));

  if (
    questions !== expected.questions ||
    subjects !== expected.subjects ||
    questionOptions !== expected.questionOptions
  ) {
    throw new Error('Prisma verification counts do not match the imported database baseline.');
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prismaClient?.$disconnect();
  });
