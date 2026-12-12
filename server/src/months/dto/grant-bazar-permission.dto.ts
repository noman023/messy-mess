import { IsMongoId } from 'class-validator';

export class GrantBazarPermissionDto {
  @IsMongoId()
  userId!: string;
}
