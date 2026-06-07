import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';

declare global {
  var questionBankPrisma: PrismaClient | undefined;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadProjectEnv(startDirectory: string) {
  let directory = startDirectory;

  for (let depth = 0; depth < 8; depth += 1) {
    const envPath = path.join(directory, '.env');
    if (fs.existsSync(envPath)) {
      loadEnv({ path: envPath, quiet: true });
      return;
    }

    const parent = path.dirname(directory);
    if (parent === directory) {
      return;
    }

    directory = parent;
  }
}

loadProjectEnv(__dirname);

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required to initialize Prisma Client.');
}

const adapter = new PrismaPg({ connectionString });

export const prisma =
  globalThis.questionBankPrisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error']
  });

if (process.env.NODE_ENV !== 'production') {
  globalThis.questionBankPrisma = prisma;
}
