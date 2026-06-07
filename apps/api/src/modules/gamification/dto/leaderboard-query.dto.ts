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
import { LeaderboardPeriod } from '@question-bank/database';

const cuidPattern = /^c[a-z0-9]{20,}$/i;

export class LeaderboardQueryDto {
  @IsOptional()
  @IsEnum(LeaderboardPeriod)
  period: LeaderboardPeriod = LeaderboardPeriod.ALL_TIME;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  gradeId?: string;

  @IsOptional()
  @IsString()
  @Matches(cuidPattern)
  subjectId?: string;

  @IsOptional()
  @Transform(({ value }) => Number(value ?? 100))
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 100;
}
