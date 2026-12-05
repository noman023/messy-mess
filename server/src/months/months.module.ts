import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Month, MonthSchema } from './schemas/month.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Month.name,
        schema: MonthSchema,
      },
    ]),
  ],
})
export class MonthsModule {}
