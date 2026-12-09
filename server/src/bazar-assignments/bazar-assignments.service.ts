import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { randomInt } from 'node:crypto';

import { BazarAssignment } from './schemas/bazar-assignment.schema.js';
import { UsersService } from '../users/users.service.js';
import { MonthsService } from '../months/months.service.js';
import { MonthStatus } from '../months/schemas/month.schema.js';

@Injectable()
export class BazarAssignmentsService {
  constructor(
    @InjectModel(BazarAssignment.name)
    private readonly bazarAssignmentModel: Model<BazarAssignment>,
    private readonly usersService: UsersService,
    private readonly monthsService: MonthsService,
  ) {}

  private shuffle<T>(items: T[]): T[] {
    const shuffled = [...items];

    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);

      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled;
  }

  async generate(monthId: string) {
    if (!Types.ObjectId.isValid(monthId)) {
      throw new BadRequestException('Invalid month ID');
    }

    // 1. Find the month and check its status.
    const month = await this.monthsService.findOne(monthId);

    if (month.status !== MonthStatus.OPEN) {
      throw new ConflictException(
        'Cannot generate assignments for a finalized month',
      );
    }

    // 2. Prevent generating assignments more than once.
    const existingAssignments = await this.bazarAssignmentModel.exists({
      monthId: new Types.ObjectId(monthId),
    });

    if (existingAssignments) {
      throw new ConflictException(
        'Assignments already generated for this month',
      );
    }

    // 3. Fetch all active users.
    const activeUsers = await this.usersService.findActiveUsers();

    if (activeUsers.length !== 10) {
      throw new BadRequestException(
        'Exactly 10 active users are required to generate assignments',
      );
    }

    // 4. Randomly shuffle the users.
    const shuffledUsers = this.shuffle(activeUsers);

    // 5. Calculate the number of days in this month.
    const lastDay = new Date(Date.UTC(month.year, month.month, 0)).getUTCDate();

    const monthPrefix = month.startDate.slice(0, 7);

    // 6. Create one assignment for each user.
    const assignments = shuffledUsers.map((user, index) => {
      const startDay = index * 3 + 1;

      // The 10th user gets all remaining days.
      const endDay = index === 9 ? lastDay : startDay + 2;

      return {
        monthId: new Types.ObjectId(monthId),
        userId: user._id,
        startDate: `${monthPrefix}-${String(startDay).padStart(2, '0')}`,
        endDate: `${monthPrefix}-${String(endDay).padStart(2, '0')}`,
        drawPosition: index + 1,
      };
    });

    // 7. Save all assignments.
    try {
      return await this.bazarAssignmentModel.insertMany(assignments);
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException(
          'Assignments already generated for this month',
        );
      }

      throw error;
    }
  }

  async findByMonth(monthId: string) {
    if (!Types.ObjectId.isValid(monthId)) {
      throw new BadRequestException('Invalid month ID');
    }

    // Make sure the month exists.
    await this.monthsService.findOne(monthId);

    return this.bazarAssignmentModel
      .find({ monthId: new Types.ObjectId(monthId) })
      .populate('userId', 'name email')
      .sort({ drawPosition: 1 })
      .exec();
  }
}
