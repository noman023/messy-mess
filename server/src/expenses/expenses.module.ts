import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Expense, ExpenseSchema } from './schemas/expense.schema.js';

import {
  BazarAssignment,
  BazarAssignmentSchema,
} from '../bazar-assignments/schemas/bazar-assignment.schema.js';

import { UsersModule } from '../users/users.module.js';
import { MonthsModule } from '../months/months.module.js';

import { ExpensesService } from './expenses.service.js';
import { ExpensesController } from './expenses.controller.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Expense.name,
        schema: ExpenseSchema,
      },
      {
        name: BazarAssignment.name,
        schema: BazarAssignmentSchema,
      },
    ]),

    UsersModule,
    MonthsModule,
  ],

  controllers: [ExpensesController],
  providers: [ExpensesService, JwtAuthGuard],
  exports: [ExpensesService],
})
export class ExpensesModule {}
