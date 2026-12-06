import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  MonthlyAccount,
  MonthlyAccountSchema,
} from './schemas/monthly-account.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: MonthlyAccount.name,
        schema: MonthlyAccountSchema,
      },
    ]),
  ],
})
export class MonthlyAccountsModule {}
