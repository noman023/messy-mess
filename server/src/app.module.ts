import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsersModule } from './users/users.module.js';
import { MonthsModule } from './months/months.module.js';
import { BazarAssignmentsModule } from './bazar-assignments/bazar-assignments.module.js';
import { MealRecordsModule } from './meal-records/meal-records.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.getOrThrow<string>('MONGODB_URI'),
      }),
    }),

    UsersModule,

    MonthsModule,

    BazarAssignmentsModule,

    MealRecordsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
