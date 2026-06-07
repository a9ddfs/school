import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { ExamAttemptMode, ExamScopeType } from '@question-bank/database';

const cuidPattern = /^c[a-z0-9]{20,}$/i;

export class CreateExamAttemptDto {
  @IsEnum(ExamAttemptMode)
  mode!: ExamAttemptMode;

  @IsEnum(ExamScopeType)
  scopeType!: ExamScopeType;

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

  @Transform(({ value }) => Number(value ?? 10))
  @IsInt()
  @Min(1)
  @Max(50)
  questionCount = 10;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(60)
  @Max(10800)
  durationSeconds?: number;
}

export class SubmitStudentAnswerDto {
  @IsString()
  @Matches(cuidPattern)
  attemptQuestionId!: string;

  @IsString()
  @Matches(/^\d+$/)
  selectedOptionId!: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  @Max(10800000)
  responseTimeMs?: number;
}

export class ExamHistoryQueryDto {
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
