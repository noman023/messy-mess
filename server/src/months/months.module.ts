import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Month, MonthSchema } from './schemas/month.schema.js';
import { MonthsService } from './months.service.js';
import { MonthsController } from './months.controller.js';
import { RolesGuard } from '../auth/roles.guard.js';

import {
  BazarAssignment,
  BazarAssignmentSchema,
} from '../bazar-assignments/schemas/bazar-assignment.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Month.name,
        schema: MonthSchema,
      },
      {
        name: BazarAssignment.name,
        schema: BazarAssignmentSchema,
      },
    ]),
  ],

  controllers: [MonthsController],
  providers: [MonthsService, RolesGuard],
  exports: [MonthsService],
})
export class MonthsModule {}
