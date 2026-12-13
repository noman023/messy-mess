import { IsInt, IsMongoId, IsString, Matches, Min } from 'class-validator';

export class CreateMealRecordDto {
  @IsMongoId()
  monthId!: string;

  @IsMongoId()
  userId!: string;

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;

  @IsInt()
  @Min(0)
  lunch!: number;

  @IsInt()
  @Min(0)
  dinner!: number;
}
