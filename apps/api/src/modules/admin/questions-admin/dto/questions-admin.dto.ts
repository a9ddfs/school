import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class AdminQuestionsQueryDto {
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
  @MaxLength(120)
  type?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  search?: string;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  reviewRequired?: boolean;
}

export class UpdateQuestionStatusDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  statusOverride?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  textOverride?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  explanationOverride?: string;
}
