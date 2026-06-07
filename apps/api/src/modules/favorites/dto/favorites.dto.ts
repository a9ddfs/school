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
import { FavoriteQuestionStatus } from '@question-bank/database';

export class FavoritesQueryDto {
  @Transform(({ value }) => Number(value ?? 1))
  @IsInt()
  @Min(1)
  page = 1;

  @Transform(({ value }) => Number(value ?? 20))
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @IsOptional()
  @IsEnum(FavoriteQuestionStatus)
  status?: FavoriteQuestionStatus;
}

export class UpdateFavoriteDto {
  @IsOptional()
  @IsEnum(FavoriteQuestionStatus)
  status?: FavoriteQuestionStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class QuestionIdParamDto {
  @IsString()
  @Matches(/^\d+$/)
  questionId!: string;
}
