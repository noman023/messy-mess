import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { MealRecord } from './schemas/meal-record.schema.js';

import { CreateMealRecordDto } from './dto/create-meal-record.dto.js';
import { UpdateMealRecordDto } from './dto/update-meal-record.dto.js';

import { MonthsService } from '../months/months.service.js';
import { UsersService } from '../users/users.service.js';
import { MonthStatus } from '../months/schemas/month.schema.js';

@Injectable()
export class MealRecordsService {
  constructor(
    @InjectModel(MealRecord.name)
    private readonly mealRecordModel: Model<MealRecord>,
    private readonly monthsService: MonthsService,
    private readonly usersService: UsersService,
  ) {}

  private validateDate(date: string) {
    const parsedDate = new Date(`${date}T00:00:00.000Z`);

    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      throw new BadRequestException('Invalid date');
    }
  }

  private validateDateInMonth(
    date: string,
    startDate: string,
    endDate: string,
  ) {
    this.validateDate(date);

    if (date < startDate || date > endDate) {
      throw new BadRequestException(
        'Meal date must be within the selected month',
      );
    }
  }

  async create(dto: CreateMealRecordDto, createdBy: string) {
    const month = await this.monthsService.findOne(dto.monthId);

    if (month.status !== MonthStatus.OPEN) {
      throw new BadRequestException('This month is finalized');
    }

    this.validateDateInMonth(dto.date, month.startDate, month.endDate);

    const user = await this.usersService.findById(dto.userId);

    if (!user || !user.isActive) {
      throw new BadRequestException('Member not found or inactive');
    }

    try {
      return await this.mealRecordModel.create({
        monthId: new Types.ObjectId(dto.monthId),
        userId: new Types.ObjectId(dto.userId),
        date: dto.date,
        lunch: dto.lunch,
        dinner: dto.dinner,
        createdBy: new Types.ObjectId(createdBy),
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'A meal record already exists for this member and date',
        );
      }

      throw error;
    }
  }

  async findByMonth(monthId: string) {
    if (!Types.ObjectId.isValid(monthId)) {
      throw new BadRequestException('Invalid month ID');
    }

    await this.monthsService.findOne(monthId);

    return this.mealRecordModel
      .find({ monthId: new Types.ObjectId(monthId) })
      .populate('userId', 'name')
      .populate('createdBy', 'name')
      .populate('updatedBy', 'name')
      .sort({ date: 1, createdAt: 1 })
      .lean()
      .exec();
  }

  async update(id: string, dto: UpdateMealRecordDto, updatedBy: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid meal record ID');
    }

    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('At least one field is required');
    }

    const record = await this.mealRecordModel.findById(id);

    if (!record) {
      throw new NotFoundException('Meal record not found');
    }

    const month = await this.monthsService.findOne(record.monthId.toString());

    if (month.status !== MonthStatus.OPEN) {
      throw new BadRequestException('This month is finalized');
    }

    const newDate = dto.date ?? record.date;

    this.validateDateInMonth(newDate, month.startDate, month.endDate);

    if (dto.date !== undefined) record.date = dto.date;
    if (dto.lunch !== undefined) record.lunch = dto.lunch;
    if (dto.dinner !== undefined) record.dinner = dto.dinner;

    record.updatedBy = new Types.ObjectId(updatedBy);

    try {
      return await record.save();
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'A meal record already exists for this member and date',
        );
      }

      throw error;
    }
  }
}
