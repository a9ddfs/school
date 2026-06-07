import { NotificationType, prisma } from '@question-bank/database';

const baseUrl = 'http://localhost:4000/api/v1';
const username = `notifications_smoke_${Date.now()}`;
const password = 'StrongPass123!';

async function main() {
  let userId: string | undefined;
  try {
    const register = await postJson('/auth/register', {
      username,
      password,
      displayName: 'Notifications Smoke',
    });
    const token = register.accessToken as string;
    const user = await prisma.user.findUniqueOrThrow({
      where: { username },
      select: { id: true },
    });
    userId = user.id;
    const notification = await prisma.notification.create({
      data: {
        userId,
        type: NotificationType.REMINDER,
        title: 'Smoke notification',
        body: 'Smoke notification body',
        metadata: { smoke: true },
      },
      select: { id: true },
    });

    const listBefore = await getJson('/notifications', token);
    await patchJson(`/notifications/${notification.id}/read`, token);
    const listAfterRead = await getJson('/notifications?status=READ', token);
    const readAll = await patchJson('/notifications/read-all', token);

    const report = {
      initialTotal: listBefore.total,
      unreadBefore: listBefore.unreadCount,
      readItemsAfterMark: listAfterRead.items?.length ?? 0,
      readAllUpdated: readAll.updated,
      safePayload: !JSON.stringify({ listBefore, listAfterRead }).match(
        /passwordHash|refreshTokenHash|DATABASE_URL|REDIS_URL/,
      ),
    };
    if (report.initialTotal < 1 || report.readItemsAfterMark < 1) {
      throw new Error('Notifications smoke did not observe read transition.');
    }
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await cleanup(userId);
  }
}

async function getJson(path: string, token: string) {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(`GET ${path} failed: ${response.status}`);
  return response.json() as Promise<any>;
}

async function postJson(path: string, body: unknown) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`POST ${path} failed: ${response.status}`);
  return response.json() as Promise<any>;
}

async function patchJson(path: string, token: string) {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(`PATCH ${path} failed: ${response.status}`);
  return response.json() as Promise<any>;
}

async function cleanup(userId?: string) {
  if (userId) {
    await prisma.notification.deleteMany({ where: { userId } });
    await prisma.userSession.deleteMany({ where: { userId } });
    await prisma.userRole.deleteMany({ where: { userId } });
    await prisma.auditLog.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
  }
  await prisma.$disconnect();
}

await main();
