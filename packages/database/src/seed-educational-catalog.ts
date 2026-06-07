import { CatalogStatus, prisma } from './index.js';

async function main() {
  const ninthGrade = await prisma.educationalGrade.upsert({
    where: { slug: 'ninth-grade' },
    update: {
      name: 'الصف التاسع',
      order: 1,
      status: CatalogStatus.ACTIVE
    },
    create: {
      slug: 'ninth-grade',
      name: 'الصف التاسع',
      order: 1
    }
  });

  const thirdSecondary = await prisma.educationalGrade.upsert({
    where: { slug: 'third-secondary' },
    update: {
      name: 'الصف الثالث الثانوي',
      order: 2,
      status: CatalogStatus.ACTIVE
    },
    create: {
      slug: 'third-secondary',
      name: 'الصف الثالث الثانوي',
      order: 2
    }
  });

  const tracks = [
    { gradeId: ninthGrade.id, slug: 'general', name: 'عام', order: 1 },
    { gradeId: thirdSecondary.id, slug: 'general', name: 'عام', order: 1 },
    { gradeId: thirdSecondary.id, slug: 'scientific', name: 'علمي', order: 2 },
    { gradeId: thirdSecondary.id, slug: 'literary', name: 'أدبي', order: 3 }
  ];

  for (const track of tracks) {
    await prisma.educationalTrack.upsert({
      where: {
        gradeId_slug: {
          gradeId: track.gradeId,
          slug: track.slug
        }
      },
      update: {
        name: track.name,
        order: track.order,
        status: CatalogStatus.ACTIVE
      },
      create: track
    });
  }

  const [gradesCount, tracksCount] = await Promise.all([
    prisma.educationalGrade.count(),
    prisma.educationalTrack.count()
  ]);

  console.log('Educational catalog seed completed.');
  console.log(`Grades: ${gradesCount}`);
  console.log(`Tracks: ${tracksCount}`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
