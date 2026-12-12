import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Month, MonthStatus } from './schemas/month.schema.js';
import { BazarAssignment } from '../bazar-assignments/schemas/bazar-assignment.schema.js';

@Injectable()
export class MonthsService {
  constructor(
    @InjectModel(Month.name)
    private readonly monthModel: Model<Month>,

    @InjectModel(BazarAssignment.name)
    private readonly bazarAssignmentModel: Model<BazarAssignment>,
  ) {}

  async create(year: number, month: number) {
    // Validate the year and month.
    if (
      !Number.isInteger(year) ||
      !Number.isInteger(month) ||
      year < 2000 ||
      month < 1 ||
      month > 12
    ) {
      throw new BadRequestException('Invalid year or month');
    }

    // Calculate the first and last dates of the selected month.
    const startDate = new Date(Date.UTC(year, month - 1, 1))
      .toISOString()
      .slice(0, 10);

    const endDate = new Date(Date.UTC(year, month, 0))
      .toISOString()
      .slice(0, 10);

    try {
      return await this.monthModel.create({
        year,
        month,
        startDate,
        endDate,
      });
    } catch (error) {
      // MongoDB error code 11000 means duplicate key.
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException('This month already exists');
      }

      throw error;
    }
  }

  async findAll() {
    return this.monthModel.find().sort({ year: -1, month: -1 }).exec();
  }

  async findOne(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid month ID');
    }

    const month = await this.monthModel.findById(id).exec();

    if (!month) {
      throw new NotFoundException('Month not found');
    }

    return month;
  }

  async getNextSuggestion() {
    const latestMonth = await this.monthModel
      .findOne()
      .sort({ year: -1, month: -1 })
      .exec();

    // If no month exists yet, suggest the current calendar month.
    if (!latestMonth) {
      const now = new Date();

      return {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
      };
    }

    const nextDate = new Date(Date.UTC(latestMonth.year, latestMonth.month, 1));

    return {
      year: nextDate.getUTCFullYear(),
      month: nextDate.getUTCMonth() + 1,
    };
  }

  async grantBazarPermission(monthId: string, userId: string) {
    const month = await this.findOne(monthId);

    if (month.status !== MonthStatus.OPEN) {
      throw new ConflictException(
        'Cannot grant permission for a finalized month',
      );
    }

    const assignment = await this.bazarAssignmentModel.exists({
      monthId: month._id,
      userId: new Types.ObjectId(userId),
    });

    if (!assignment) {
      throw new BadRequestException(
        'This user does not have an assignment for this month',
      );
    }

    month.bazarEntryPermissionUserId = new Types.ObjectId(userId);
    month.bazarEntryPermissionGrantedAt = new Date();

    await month.save();

    return {
      message: 'Bazar entry permission granted',
      userId,
      grantedAt: month.bazarEntryPermissionGrantedAt,
    };
  }

  async revokeBazarPermission(monthId: string) {
    const month = await this.findOne(monthId);

    if (month.status !== MonthStatus.OPEN) {
      throw new ConflictException(
        'Cannot revoke permission for a finalized month',
      );
    }

    month.bazarEntryPermissionUserId = null;
    month.bazarEntryPermissionGrantedAt = null;

    await month.save();

    return {
      message: 'Bazar entry permission revoked',
    };
  }
}
