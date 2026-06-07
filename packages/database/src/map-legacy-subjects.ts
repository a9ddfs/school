import { CatalogStatus, prisma } from './index.js';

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

  const legacySubjects = await prisma.subjects.findMany({
    orderBy: { id: 'asc' },
    include: {
      _count: {
        select: { questions: true }
      }
    }
  });

  let subjectsCreatedOrUpdated = 0;
  let mappingsCreatedOrKept = 0;

  for (const [index, legacySubject] of legacySubjects.entries()) {
    const slug = `legacy-subject-${legacySubject.id.toString()}`;
    const educationalSubject = await prisma.educationalSubject.upsert({
      where: {
        gradeId_trackId_slug: {
          gradeId: grade.id,
          trackId: track.id,
          slug
        }
      },
      update: {
        name: legacySubject.name_ar,
        order: index + 1,
        status: CatalogStatus.ACTIVE
      },
      create: {
        gradeId: grade.id,
        trackId: track.id,
        slug,
        name: legacySubject.name_ar,
        description: legacySubject.name_en ?? undefined,
        order: index + 1
      }
    });

    await prisma.legacySubjectMapping.upsert({
      where: {
        legacySubjectId_educationalSubjectId: {
          legacySubjectId: legacySubject.id,
          educationalSubjectId: educationalSubject.id
        }
      },
      update: {
        notes:
          'Mapped from legacy subject without changing legacy subject data.'
      },
      create: {
        legacySubjectId: legacySubject.id,
        educationalSubjectId: educationalSubject.id,
        notes:
          'Mapped from legacy subject without changing legacy subject data.'
      }
    });

    subjectsCreatedOrUpdated += 1;
    mappingsCreatedOrKept += 1;
    console.log(
      `Mapped legacy subject ${legacySubject.id.toString()} (${legacySubject._count.questions} questions).`
    );
  }

  console.log('Legacy subject mapping completed.');
  console.log(`Educational subjects processed: ${subjectsCreatedOrUpdated}`);
  console.log(`Mappings processed: ${mappingsCreatedOrKept}`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
