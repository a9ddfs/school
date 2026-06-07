import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { ClassificationStatus } from '@question-bank/database';
import { PaginationQueryDto } from './pagination-query.dto.js';

const cuidPattern = /^c[a-z0-9]{20,}$/i;

export class GradeSubjectsQueryDto {
  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  trackId?: string;
}

export class CatalogQuestionsQueryDto extends PaginationQueryDto {
  @IsString()
  @Matches(cuidPattern)
  gradeId!: string;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  trackId?: string;

  @IsString()
  @Matches(cuidPattern)
  subjectId!: string;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  unitId?: string;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  lessonId?: string;

  @IsOptional()
  @IsEnum(ClassificationStatus)
  status?: ClassificationStatus;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  type?: string;

  @Transform(({ value }) => {
    if (value === undefined) {
      return true;
    }

    return value === true || value === 'true';
  })
  @IsBoolean()
  readyOnly = true;
}
