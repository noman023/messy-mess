import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MealRecord, MealRecordSchema } from './schemas/meal-record.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: MealRecord.name,
        schema: MealRecordSchema,
      },
    ]),
  ],
})
export class MealRecordsModule {}
