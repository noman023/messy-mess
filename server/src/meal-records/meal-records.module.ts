import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { MealRecord, MealRecordSchema } from './schemas/meal-record.schema.js';
import { MealRecordsController } from './meal-records.controller.js';
import { MealRecordsService } from './meal-records.service.js';
import { UsersModule } from '../users/users.module.js';
import { MonthsModule } from '../months/months.module.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: MealRecord.name,
        schema: MealRecordSchema,
      },
    ]),

    UsersModule,
    MonthsModule,
  ],

  controllers: [MealRecordsController],
  providers: [MealRecordsService, JwtAuthGuard, RolesGuard],
})
export class MealRecordsModule {}
