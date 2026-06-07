import { prisma } from "./client.js";

const roles = [
  {
    slug: "student",
    name: "Student",
    description: "Default role for student accounts.",
    isSystem: true,
  },
  {
    slug: "content_editor",
    name: "Content Editor",
    description: "Can manage educational catalog content.",
    isSystem: true,
  },
  {
    slug: "content_reviewer",
    name: "Content Reviewer",
    description: "Can review educational catalog classifications.",
    isSystem: true,
  },
  {
    slug: "admin",
    name: "Admin",
    description: "System administration role assigned manually only.",
    isSystem: true,
  },
];

const permissions = [
  {
    code: "auth.me.read",
    name: "Read own account",
  },
  {
    code: "auth.sessions.read",
    name: "Read own sessions",
  },
  {
    code: "auth.sessions.revoke",
    name: "Revoke own sessions",
  },
  {
    code: "challenges.join",
    name: "Join realtime challenges",
  },
  {
    code: "challenges.create",
    name: "Create realtime challenges",
  },
  {
    code: "challenges.read.self",
    name: "Read own challenges",
  },
  {
    code: "challenges.invite",
    name: "Invite students to challenges",
  },
  {
    code: "challenges.cancel",
    name: "Cancel own waiting challenges",
  },
  {
    code: "catalog.read",
    name: "Read educational catalog",
  },
  {
    code: "catalog.manage",
    name: "Manage educational catalog",
  },
  {
    code: "catalog.classifications.review",
    name: "Review educational catalog classifications",
  },
  {
    code: "content.questions.create",
    name: "Create managed question content",
  },
  {
    code: "content.questions.update",
    name: "Update managed question content",
  },
  {
    code: "content.questions.review",
    name: "Review question content",
  },
  {
    code: "content.questions.publish",
    name: "Publish question content",
  },
  {
    code: "exams.take",
    name: "Take exams and training attempts",
  },
  {
    code: "exams.read.self",
    name: "Read own exam attempts and results",
  },
  {
    code: "wrong_answers.read.self",
    name: "Read own wrong answers",
  },
  {
    code: "profile.read.self",
    name: "Read own profile",
  },
  {
    code: "profile.update.self",
    name: "Update own profile",
  },
  {
    code: "favorites.read.self",
    name: "Read own favorite questions",
  },
  {
    code: "favorites.manage.self",
    name: "Manage own favorite questions",
  },
  {
    code: "progress.read.self",
    name: "Read own learning progress",
  },
  {
    code: "gamification.read.self",
    name: "Read own points and achievements",
  },
  {
    code: "leaderboards.read",
    name: "Read leaderboards",
  },
  {
    code: "achievements.read.self",
    name: "Read own achievements",
  },
  {
    code: "notifications.read.self",
    name: "Read own notifications",
  },
  {
    code: "notifications.manage.self",
    name: "Manage own notifications",
  },
  {
    code: "ministerial_models.read",
    name: "Read published ministerial models",
  },
  {
    code: "ministerial_models.take",
    name: "Take ministerial model attempts",
  },
  {
    code: "ministerial_models.manage",
    name: "Manage ministerial models",
  },
  {
    code: "admin.users.manage",
    name: "Manage users",
  },
  {
    code: "users.read",
    name: "Read users",
  },
  {
    code: "users.manage",
    name: "Manage user status",
  },
  {
    code: "audit.read",
    name: "Read audit logs",
  },
  {
    code: "admin.roles.manage",
    name: "Manage roles and permissions",
  },
];

async function main() {
  await prisma.role.createMany({
    data: roles,
    skipDuplicates: true,
  });

  await prisma.permission.createMany({
    data: permissions,
    skipDuplicates: true,
  });

  const [
    studentRole,
    adminRole,
    contentEditorRole,
    contentReviewerRole,
    allPermissions,
  ] = await Promise.all([
    prisma.role.findUniqueOrThrow({ where: { slug: "student" } }),
    prisma.role.findUniqueOrThrow({ where: { slug: "admin" } }),
    prisma.role.findUniqueOrThrow({ where: { slug: "content_editor" } }),
    prisma.role.findUniqueOrThrow({ where: { slug: "content_reviewer" } }),
    prisma.permission.findMany(),
  ]);

  const studentPermissionCodes = new Set([
    "auth.me.read",
    "auth.sessions.read",
    "auth.sessions.revoke",
    "challenges.join",
    "challenges.create",
    "challenges.read.self",
    "challenges.invite",
    "challenges.cancel",
    "catalog.read",
    "exams.take",
    "exams.read.self",
    "wrong_answers.read.self",
    "profile.read.self",
    "profile.update.self",
    "favorites.read.self",
    "favorites.manage.self",
    "progress.read.self",
    "gamification.read.self",
    "leaderboards.read",
    "achievements.read.self",
    "notifications.read.self",
    "notifications.manage.self",
    "ministerial_models.read",
    "ministerial_models.take",
  ]);
  const contentEditorPermissionCodes = new Set([
    "catalog.read",
    "catalog.manage",
    "content.questions.create",
    "content.questions.update",
    "content.questions.review",
    "content.questions.publish",
    "ministerial_models.manage",
  ]);
  const contentReviewerPermissionCodes = new Set([
    "catalog.read",
    "catalog.classifications.review",
    "content.questions.review",
    "ministerial_models.manage",
  ]);

  await prisma.rolePermission.createMany({
    data: allPermissions
      .filter((permission) => studentPermissionCodes.has(permission.code))
      .map((permission) => ({
        roleId: studentRole.id,
        permissionId: permission.id,
      })),
    skipDuplicates: true,
  });

  await prisma.rolePermission.createMany({
    data: allPermissions.map((permission) => ({
      roleId: adminRole.id,
      permissionId: permission.id,
    })),
    skipDuplicates: true,
  });

  await prisma.rolePermission.createMany({
    data: allPermissions
      .filter((permission) => contentEditorPermissionCodes.has(permission.code))
      .map((permission) => ({
        roleId: contentEditorRole.id,
        permissionId: permission.id,
      })),
    skipDuplicates: true,
  });

  await prisma.rolePermission.createMany({
    data: allPermissions
      .filter((permission) =>
        contentReviewerPermissionCodes.has(permission.code),
      )
      .map((permission) => ({
        roleId: contentReviewerRole.id,
        permissionId: permission.id,
      })),
    skipDuplicates: true,
  });

  console.log("Auth seed completed.");
  console.log(`Roles: ${roles.length}`);
  console.log(`Permissions: ${permissions.length}`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
