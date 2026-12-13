import { IsInt, IsOptional, IsString, Matches, Min } from 'class-validator';

export class UpdateMealRecordDto {
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  lunch?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  dinner?: number;
}
