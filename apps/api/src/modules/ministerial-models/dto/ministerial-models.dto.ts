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
  MinisterialExamRound,
  MinisterialModelStatus,
} from '@question-bank/database';

const cuidPattern = /^c[a-z0-9]{20,}$/i;

export class MinisterialModelsQueryDto {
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
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1900)
  @Max(2100)
  year?: number;

  @IsOptional()
  @IsEnum(MinisterialExamRound)
  round?: MinisterialExamRound;

  @Transform(({ value }) => Number(value ?? 1))
  @IsInt()
  @Min(1)
  page = 1;

  @Transform(({ value }) => Number(value ?? 20))
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}

export class CreateMinisterialModelDto {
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

  @IsString()
  @MaxLength(180)
  title!: string;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  year?: number;

  @IsOptional()
  @IsEnum(MinisterialExamRound)
  round?: MinisterialExamRound;

  @IsOptional()
  @IsInt()
  @Min(60)
  @Max(10800)
  durationSeconds?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}

export class UpdateMinisterialModelDto {
  @IsOptional()
  @IsString()
  @MaxLength(180)
  title?: string;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  year?: number;

  @IsOptional()
  @IsEnum(MinisterialExamRound)
  round?: MinisterialExamRound;

  @IsOptional()
  @IsInt()
  @Min(60)
  @Max(10800)
  durationSeconds?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @IsEnum(MinisterialModelStatus)
  status?: MinisterialModelStatus;
}

export class AddMinisterialModelQuestionDto {
  @IsString()
  @Matches(/^\d+$/)
  questionId!: string;

  @IsInt()
  @Min(1)
  @Max(500)
  order!: number;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @Min(0)
  @Max(1000)
  score?: number;
}

export class UpdateMinisterialModelStatusDto {
  @IsEnum(MinisterialModelStatus)
  status!: MinisterialModelStatus;
}
