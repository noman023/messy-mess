import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { Expense } from './schemas/expense.schema.js';
import { BazarAssignment } from '../bazar-assignments/schemas/bazar-assignment.schema.js';
import { MonthsService } from '../months/months.service.js';
import { UsersService } from '../users/users.service.js';
import { MonthStatus } from '../months/schemas/month.schema.js';
import { CreateExpenseDto } from './dto/create-expense.dto.js';
import { UpdateExpenseDto } from './dto/update-expense.dto.js';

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

  async create(
    dto: CreateExpenseDto,
    createdBy: string,
    role: 'admin' | 'member',
  ) {
    // 1. Find the month.
    const month = await this.monthsService.findOne(dto.monthId);

    if (month.status !== MonthStatus.OPEN) {
      throw new ConflictException('This month is finalized');
    }

    // 2. Regular members must have bazar-entry permission.
    if (
      role === 'member' &&
      month.bazarEntryPermissionUserId?.toString() !== createdBy
    ) {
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

    // 4. Find the assignment in this month.
    const assignmentQuery: {
      _id: Types.ObjectId;
      monthId: Types.ObjectId;
      userId?: Types.ObjectId;
    } = {
      _id: new Types.ObjectId(dto.assignmentId),
      monthId: month._id,
    };

    // Members can only use their own assignment.
    if (role === 'member') {
      assignmentQuery.userId = new Types.ObjectId(createdBy);
    }

    const assignment = await this.bazarAssignmentModel
      .findOne(assignmentQuery)
      .exec();

    if (!assignment) {
      throw new BadRequestException(
        'Invalid bazar assignment for this user and month',
      );
    }

    // 5. Expense date must fall within the assignment.
    if (dto.date < assignment.startDate || dto.date > assignment.endDate) {
      throw new BadRequestException(
        'Expense date must be within the assigned bazar dates',
      );
    }

    // 6. Members must be recorded as the payer themselves.
    if (dto.paidBy !== assignment.userId.toString()) {
      throw new BadRequestException(
        'Payer must be the member assigned to this bazar date range',
      );
    }

    // 7. Verify that the payer is an active member.
    const payer = await this.usersService.findById(dto.paidBy);

    if (!payer || !payer.isActive) {
      throw new BadRequestException('Invalid or inactive member in paidBy');
    }

    // 8. Convert Taka to Poisha.
    const amountPoisha = Math.round(dto.amountTaka * 100);

    if (!Number.isSafeInteger(amountPoisha)) {
      throw new BadRequestException('Invalid expense amount');
    }

    // 9. Save the expense.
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

  async update(
    expenseId: string,
    dto: UpdateExpenseDto,
    updatedBy: string,
    role: 'admin' | 'member',
  ) {
    // 1. Validate expense ID.
    if (!Types.ObjectId.isValid(expenseId)) {
      throw new BadRequestException('Invalid expense ID');
    }

    const expense = await this.expenseModel.findById(expenseId).exec();

    if (!expense) {
      throw new NotFoundException('Expense not found');
    }

    // 2. Check month status.
    const month = await this.monthsService.findOne(expense.monthId.toString());

    if (month.status !== MonthStatus.OPEN) {
      throw new ConflictException('This month is finalized');
    }

    // 3. Regular members must have bazar-entry permission.
    if (
      role === 'member' &&
      month.bazarEntryPermissionUserId?.toString() !== updatedBy
    ) {
      throw new ForbiddenException(
        'You do not have bazar-entry permission for this month',
      );
    }

    // 4. Find the assignment belonging to this expense.
    const assignmentQuery: {
      _id: Types.ObjectId;
      monthId: Types.ObjectId;
      userId?: Types.ObjectId;
    } = {
      _id: expense.assignmentId,
      monthId: expense.monthId,
    };

    // Members can only edit their own assignment's expenses.
    if (role === 'member') {
      assignmentQuery.userId = new Types.ObjectId(updatedBy);
    }

    const assignment = await this.bazarAssignmentModel
      .findOne(assignmentQuery)
      .exec();

    if (!assignment) {
      throw new ForbiddenException('You cannot modify this expense');
    }

    // 5. Validate date if supplied.
    if (dto.date !== undefined) {
      const parsedDate = new Date(`${dto.date}T00:00:00.000Z`);

      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== dto.date
      ) {
        throw new BadRequestException('Invalid expense date');
      }

      if (dto.date < assignment.startDate || dto.date > assignment.endDate) {
        throw new BadRequestException(
          'Expense date must be within the assigned bazar dates',
        );
      }

      expense.date = dto.date;
    }

    // 6. Payer must always be the assigned member.
    if (
      dto.paidBy !== undefined &&
      dto.paidBy !== assignment.userId.toString()
    ) {
      throw new BadRequestException(
        'Payer must be the member assigned to this bazar duty',
      );
    }

    // 7. Update description.
    if (dto.description !== undefined) {
      expense.description = dto.description;
    }

    // 8. Update amount.
    if (dto.amountTaka !== undefined) {
      const amountPoisha = Math.round(dto.amountTaka * 100);

      if (!Number.isSafeInteger(amountPoisha)) {
        throw new BadRequestException('Invalid expense amount');
      }

      expense.amountPoisha = amountPoisha;
    }

    // 9. Save changes.
    const updatedExpense = await expense.save();

    const { amountPoisha, ...expenseData } = updatedExpense.toObject();

    return {
      ...expenseData,
      amountTaka: amountPoisha / 100,
    };
  }
}
