import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsersModule } from './users/users.module.js';
import { MonthsModule } from './months/months.module.js';
import { BazarAssignmentsModule } from './bazar-assignments/bazar-assignments.module.js';
import { MealRecordsModule } from './meal-records/meal-records.module.js';
import { ExpensesModule } from './expenses/expenses.module.js';
import { MonthlyAccountsModule } from './monthly-accounts/monthly-accounts.module.js';
import { AuthModule } from './auth/auth.module.js';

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
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
      }),
    }),

    UsersModule,

    MonthsModule,

    BazarAssignmentsModule,

    MealRecordsModule,

    ExpensesModule,

    MonthlyAccountsModule,

    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
