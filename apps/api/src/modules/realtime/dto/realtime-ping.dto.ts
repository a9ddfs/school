import { IsISO8601, IsOptional, IsString, MaxLength } from 'class-validator';

export class RealtimePingDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  requestId?: string;

  @IsOptional()
  @IsString()
  @IsISO8601()
  sentAt?: string;
}
