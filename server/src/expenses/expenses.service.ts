import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Expense } from './schemas/expense.schema.js';
import { BazarAssignment } from '../bazar-assignments/schemas/bazar-assignment.schema.js';
import { MonthsService } from '../months/months.service.js';
import { UsersService } from '../users/users.service.js';
import { MonthStatus } from '../months/schemas/month.schema.js';
import { CreateExpenseDto } from './dto/create-expense.dto.js';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectModel(Expense.name)
    private readonly expenseModel: Model<Expense>,

    @InjectModel(BazarAssignment.name)
    private readonly bazarAssignmentModel: Model<BazarAssignment>,

    private readonly monthsService: MonthsService,
    private readonly usersService: UsersService,
  ) {}

  async create(dto: CreateExpenseDto, createdBy: string) {
    // 1. Find the month.
    const month = await this.monthsService.findOne(dto.monthId);

    if (month.status !== MonthStatus.OPEN) {
      throw new ConflictException('This month is finalized');
    }

    // 2. Check bazar-entry permission.
    if (month.bazarEntryPermissionUserId?.toString() !== createdBy) {
      throw new ForbiddenException(
        'You do not have bazar-entry permission for this month',
      );
    }

    // 3. Validate that the date is a real calendar date.
    const parsedDate = new Date(`${dto.date}T00:00:00.000Z`);

    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== dto.date
    ) {
      throw new BadRequestException('Invalid expense date');
    }

    // 4. Find this user's assignment for this month.
    const assignment = await this.bazarAssignmentModel
      .findOne({
        _id: new Types.ObjectId(dto.assignmentId),
        monthId: month._id,
        userId: new Types.ObjectId(createdBy),
      })
      .exec();

    if (!assignment) {
      throw new BadRequestException(
        'Invalid bazar assignment for this user and month',
      );
    }

    // 5. Check that the expense date falls within the assignment.
    if (dto.date < assignment.startDate || dto.date > assignment.endDate) {
      throw new BadRequestException(
        'Expense date must be within your assigned bazar dates',
      );
    }

    // 6. Verify who actually paid.
    const payer = await this.usersService.findById(dto.paidBy);

    if (!payer || !payer.isActive) {
      throw new BadRequestException('Invalid or inactive member in paidBy');
    }

    // 7. Convert the amount from Taka to Poisha and check if it's a safe integer.
    const amountPoisha = Math.round(dto.amountTaka * 100);

    if (!Number.isSafeInteger(amountPoisha)) {
      throw new BadRequestException('Invalid expense amount');
    }

    // 8. Save the expense.
    const expense = await this.expenseModel.create({
      monthId: month._id,
      assignmentId: assignment._id,
      paidBy: new Types.ObjectId(dto.paidBy),
      createdBy: new Types.ObjectId(createdBy),
      date: dto.date,
      description: dto.description,
      amountPoisha,
    });

    const { amountPoisha: storedAmount, ...expenseData } = expense.toObject();

    return {
      ...expenseData,
      amountTaka: storedAmount / 100,
    };
  }

  async findByMonth(monthId: string) {
    if (!Types.ObjectId.isValid(monthId)) {
      throw new BadRequestException('Invalid month ID');
    }

    // Make sure the month exists.
    await this.monthsService.findOne(monthId);

    const expenses = await this.expenseModel
      .find({ monthId: new Types.ObjectId(monthId) })
      .populate('paidBy', 'name')
      .populate('createdBy', 'name')
      .sort({ date: 1, createdAt: 1 })
      .lean()
      .exec();

    // Convert Poisha to Taka for the frontend.
    return expenses.map(({ amountPoisha, ...expense }) => ({
      ...expense,
      amountTaka: amountPoisha / 100,
    }));
  }
}
