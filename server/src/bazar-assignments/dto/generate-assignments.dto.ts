import { IsMongoId } from 'class-validator';

export class GenerateAssignmentsDto {
  @IsMongoId()
  monthId!: string;
}
