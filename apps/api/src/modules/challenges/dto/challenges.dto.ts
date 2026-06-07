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
import { ChallengeType } from '@question-bank/database';

const cuidPattern = /^c[a-z0-9]{20,}$/i;

export class CreateChallengeDto {
  @IsEnum(ChallengeType)
  type!: ChallengeType;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  title?: string;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  gradeId?: string;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  subjectId?: string;

  @Transform(({ value }) => Number(value ?? 5))
  @IsInt()
  @Min(1)
  @Max(30)
  questionCount = 5;

  @Transform(({ value }) => Number(value ?? 60))
  @IsInt()
  @Min(10)
  @Max(600)
  durationSeconds = 60;

  @Transform(({ value }) => Number(value ?? 2))
  @IsInt()
  @Min(2)
  @Max(30)
  maxPlayers = 2;
}

export class InviteChallengeDto {
  @IsString()
  @Matches(cuidPattern)
  inviteeId!: string;
}

export class ChallengeHistoryQueryDto {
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

export class ChallengeIdDto {
  @IsString()
  @Matches(cuidPattern)
  challengeId!: string;
}

export class ChallengeAnswerDto {
  @IsString()
  @Matches(cuidPattern)
  challengeId!: string;

  @IsString()
  @Matches(cuidPattern)
  challengeQuestionId!: string;

  @IsString()
  @Matches(/^\d+$/)
  selectedOptionId!: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(0)
  @Max(600000)
  responseTimeMs?: number;
}
