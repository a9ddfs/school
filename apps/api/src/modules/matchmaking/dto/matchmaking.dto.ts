import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

const cuidPattern = /^c[a-z0-9]{20,}$/i;

export class MatchmakingJoinDto {
  @IsString()
  @Matches(cuidPattern)
  gradeId!: string;

  @IsString()
  @Matches(cuidPattern)
  subjectId!: string;
}

export class AsyncChallengeDto {
  @IsString()
  @Matches(cuidPattern)
  challengeId!: string;
}

export class DailyChallengeQueryDto {
  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  gradeId?: string;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  subjectId?: string;
}

export class DailyChallengeAttemptDto extends DailyChallengeQueryDto {
  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  official = true;
}

export class DailyChallengeConfigDto extends DailyChallengeQueryDto {
  @Transform(({ value }) => Number(value ?? 5))
  @IsInt()
  @Min(1)
  @Max(30)
  questionCount = 5;
}
