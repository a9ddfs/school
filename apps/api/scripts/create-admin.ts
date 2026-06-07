import { createInterface } from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import argon2 from 'argon2';
import { prisma } from '@question-bank/database';

function readArg(name: string) {
  const prefix = `--${name}=`;
  return process.argv.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
}

function assertStrongPassword(password: string) {
  if (
    password.length < 14 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    throw new Error(
      'Password must be at least 14 characters and include upper, lower, number, and symbol characters.',
    );
  }
}

async function promptMissing() {
  const rl = createInterface({ input, output });
  try {
    const username = readArg('username') ?? (await rl.question('Username: '));
    const displayName =
      readArg('displayName') ?? (await rl.question('Display name: '));
    const password = readArg('password') ?? (await rl.question('Password: '));
    return { username, displayName, password };
  } finally {
    rl.close();
  }
}

const { username, displayName, password } = await promptMissing();
assertStrongPassword(password);

const adminRole = await prisma.role.findUniqueOrThrow({
  where: { slug: 'admin' },
});
const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
const user = await prisma.user.upsert({
  where: { username },
  update: {
    displayName,
    passwordHash,
    status: 'ACTIVE',
  },
  create: {
    username,
    displayName,
    passwordHash,
    status: 'ACTIVE',
  },
});

await prisma.userRole.upsert({
  where: {
    userId_roleId: {
      userId: user.id,
      roleId: adminRole.id,
    },
  },
  update: {},
  create: {
    userId: user.id,
    roleId: adminRole.id,
  },
});

await prisma.auditLog.create({
  data: {
    userId: user.id,
    event: 'auth.admin.created_or_updated',
    severity: 'WARNING',
    metadata: { source: 'manual_script' },
  },
});

await prisma.$disconnect();
console.log('Admin account created or updated.');
