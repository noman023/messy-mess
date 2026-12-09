import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import {
  BazarAssignment,
  BazarAssignmentSchema,
} from './schemas/bazar-assignment.schema.js';

import { BazarAssignmentsService } from './bazar-assignments.service.js';
import { BazarAssignmentsController } from './bazar-assignments.controller.js';

import { UsersModule } from '../users/users.module.js';
import { MonthsModule } from '../months/months.module.js';

import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: BazarAssignment.name,
        schema: BazarAssignmentSchema,
      },
    ]),

    UsersModule,
    MonthsModule,
  ],

  controllers: [BazarAssignmentsController],

  providers: [BazarAssignmentsService, JwtAuthGuard, RolesGuard],

  exports: [BazarAssignmentsService],
})
export class BazarAssignmentsModule {}
