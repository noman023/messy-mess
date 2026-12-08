import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Month, MonthSchema } from './schemas/month.schema.js';
import { MonthsService } from './months.service.js';
import { MonthsController } from './months.controller.js';
import { RolesGuard } from '../auth/roles.guard.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: Month.name,
        schema: MonthSchema,
      },
    ]),
  ],

  controllers: [MonthsController],
  providers: [MonthsService, RolesGuard],
  exports: [MonthsService],
})
export class MonthsModule {}
