import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import {
  MonthlyAccount,
  MonthlyAccountSchema,
} from './schemas/monthly-account.schema.js';
import { Expense, ExpenseSchema } from '../expenses/schemas/expense.schema.js';
import {
  MealRecord,
  MealRecordSchema,
} from '../meal-records/schemas/meal-record.schema.js';
import { Month, MonthSchema } from '../months/schemas/month.schema.js';
import { User, UserSchema } from '../users/schemas/user.schema.js';

import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';

import { MonthlyAccountsService } from './monthly-accounts.service.js';
import { MonthlyAccountsController } from './monthly-accounts.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MonthlyAccount.name, schema: MonthlyAccountSchema },
      { name: Expense.name, schema: ExpenseSchema },
      { name: MealRecord.name, schema: MealRecordSchema },
      { name: Month.name, schema: MonthSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],

  controllers: [MonthlyAccountsController],
  providers: [JwtAuthGuard, RolesGuard, MonthlyAccountsService],
})
export class MonthlyAccountsModule {}
