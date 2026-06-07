import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  CatalogStatus,
  ClassificationSource,
  ClassificationStatus,
} from '@question-bank/database';
import { cuidPattern } from '../../admin-common.js';

export class CatalogItemDto {
  @IsString()
  @MaxLength(120)
  slug!: string;

  @IsString()
  @MaxLength(160)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @Transform(({ value }) => Number(value ?? 0))
  @IsInt()
  @Min(0)
  @Max(10000)
  order = 0;

  @IsOptional()
  @IsEnum(CatalogStatus)
  status?: CatalogStatus;
}

export class UpdateCatalogItemDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  @Max(10000)
  order?: number;

  @IsOptional()
  @IsEnum(CatalogStatus)
  status?: CatalogStatus;
}

export class CreateTrackDto extends CatalogItemDto {
  @IsString()
  @Matches(cuidPattern)
  gradeId!: string;
}

export class CreateSubjectDto extends CatalogItemDto {
  @IsString()
  @Matches(cuidPattern)
  gradeId!: string;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  trackId?: string;
}

export class CreateUnitDto extends CatalogItemDto {
  @IsString()
  @Matches(cuidPattern)
  subjectId!: string;
}

export class CreateLessonDto extends CatalogItemDto {
  @IsString()
  @Matches(cuidPattern)
  unitId!: string;
}

export class AdminClassificationsQueryDto {
  @IsOptional()
  @Transform(({ value }) => Number(value ?? 1))
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Transform(({ value }) => Number(value ?? 20))
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  gradeId?: string;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  subjectId?: string;

  @IsOptional()
  @IsEnum(ClassificationStatus)
  status?: ClassificationStatus;
}

export class UpdateClassificationDto {
  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  gradeId?: string;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  trackId?: string;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  subjectId?: string;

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
  @IsEnum(ClassificationSource)
  source?: ClassificationSource;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
