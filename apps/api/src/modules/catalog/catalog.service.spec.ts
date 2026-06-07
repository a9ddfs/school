import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CatalogService } from './catalog.service.js';
import { CatalogQuestionsQueryDto } from './dto/catalog-query.dto.js';

describe('CatalogService', () => {
  const service = new CatalogService();

  it('lists seeded grades idempotently', async () => {
    const grades = await service.getGrades();

    expect(grades.map((grade) => grade.slug)).toEqual(
      expect.arrayContaining(['ninth-grade', 'third-secondary']),
    );
  });

  it('lists legacy subject mappings as third-secondary educational subjects', async () => {
    const thirdSecondary = (await service.getGrades()).find(
      (grade) => grade.slug === 'third-secondary',
    );

    expect(thirdSecondary).toBeTruthy();
    const subjects = await service.getSubjects(thirdSecondary?.id ?? '');
    expect(subjects).toHaveLength(5);
  });

  it('validates pagination defaults', async () => {
    const dto = plainToInstance(CatalogQuestionsQueryDto, {
      gradeId: 'c12345678901234567890',
      subjectId: 'c12345678901234567891',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(20);
    expect(dto.readyOnly).toBe(true);
  });

  it('rejects limit greater than 100', async () => {
    const dto = plainToInstance(CatalogQuestionsQueryDto, {
      gradeId: 'c12345678901234567890',
      subjectId: 'c12345678901234567891',
      limit: '101',
    });

    await expect(validate(dto)).resolves.not.toHaveLength(0);
  });

  it('returns paginated questions', async () => {
    const query = await firstQuestionQuery();
    const result = await service.getQuestions(query);

    expect(result.page).toBe(1);
    expect(result.limit).toBe(2);
    expect(result.total).toBeGreaterThan(0);
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.items.length).toBeLessThanOrEqual(2);
  });

  it('does not expose option correctness flags', async () => {
    const query = await firstQuestionQuery();
    const result = await service.getQuestions(query);
    const optionJson = JSON.stringify(result.items[0]?.options ?? []);

    expect(optionJson).not.toContain('isCorrect');
    expect(optionJson).not.toContain('is_correct');
  });

  it('does not expose answer fields', async () => {
    const query = await firstQuestionQuery();
    const result = await service.getQuestions(query);
    const questionJson = JSON.stringify(result.items[0]);

    expect(questionJson).not.toContain('correct_answer');
    expect(questionJson).not.toContain('correctOption');
    expect(questionJson).not.toContain('explanation');
  });

  it('rejects a unit that does not belong to the subject', async () => {
    const query = await firstQuestionQuery();
    query.unitId = 'c12345678901234567899';

    await expect(service.getQuestions(query)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('requires unitId when lessonId is provided', async () => {
    const query = await firstQuestionQuery();
    query.lessonId = 'c12345678901234567898';

    await expect(service.getQuestions(query)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('returns empty unit and lesson lists safely before lesson classification', async () => {
    const query = await firstQuestionQuery();

    await expect(service.getUnits(query.subjectId)).resolves.toEqual([]);
    await expect(service.getLessons('c12345678901234567897')).resolves.toEqual(
      [],
    );
  });

  async function firstQuestionQuery(): Promise<CatalogQuestionsQueryDto> {
    const grades = await service.getGrades();
    const grade = grades.find((item) => item.slug === 'third-secondary');
    if (!grade) {
      throw new Error('third-secondary grade is missing');
    }
    const subjects = await service.getSubjects(grade.id);
    const subject = subjects[0];
    if (!subject) {
      throw new Error('educational subject is missing');
    }

    return plainToInstance(CatalogQuestionsQueryDto, {
      gradeId: grade.id,
      subjectId: subject.id,
      page: '1',
      limit: '2',
    });
  }
});
