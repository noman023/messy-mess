import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  BazarAssignment,
  BazarAssignmentSchema,
} from './schemas/bazar-assignment.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: BazarAssignment.name,
        schema: BazarAssignmentSchema,
      },
    ]),
  ],
})
export class BazarAssignmentsModule {}
