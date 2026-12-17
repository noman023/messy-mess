import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { MonthlyAccount } from './schemas/monthly-account.schema.js';
import { Expense } from '../expenses/schemas/expense.schema.js';
import { MealRecord } from '../meal-records/schemas/meal-record.schema.js';
import { Month, MonthStatus } from '../months/schemas/month.schema.js';
import { User } from '../users/schemas/user.schema.js';

@Injectable()
export class MonthlyAccountsService {
  constructor(
    @InjectModel(MonthlyAccount.name)
    private readonly monthlyAccountModel: Model<MonthlyAccount>,

    @InjectModel(Expense.name)
    private readonly expenseModel: Model<Expense>,

    @InjectModel(MealRecord.name)
    private readonly mealRecordModel: Model<MealRecord>,

    @InjectModel(Month.name)
    private readonly monthModel: Model<Month>,

    @InjectModel(User.name)
    private readonly userModel: Model<User>,
  ) {}

  // Calculate the account without saving it.
  private async calculatePreview(monthId: string) {
    if (!Types.ObjectId.isValid(monthId)) {
      throw new BadRequestException('Invalid month ID');
    }

    const monthObjectId = new Types.ObjectId(monthId);

    const month = await this.monthModel.findById(monthObjectId);

    if (!month) {
      throw new NotFoundException('Month not found');
    }

    if (month.status !== MonthStatus.OPEN) {
      throw new BadRequestException(
        'Cannot preview an already finalized month',
      );
    }

    const existingAccount = await this.monthlyAccountModel.findOne({
      monthId: monthObjectId,
    });

    if (existingAccount) {
      throw new ConflictException('Monthly account already exists');
    }

    const [expenses, mealRecords] = await Promise.all([
      this.expenseModel
        .find({ monthId: monthObjectId })
        .select('paidBy amountPoisha')
        .lean()
        .exec(),

      this.mealRecordModel
        .find({ monthId: monthObjectId })
        .select('userId lunch dinner')
        .lean()
        .exec(),
    ]);

    const memberIds = new Set<string>();

    const expenseTotals = new Map<string, number>();

    let totalExpensesPoisha = 0;

    for (const expense of expenses) {
      const userId = expense.paidBy.toString();

      memberIds.add(userId);

      expenseTotals.set(
        userId,
        (expenseTotals.get(userId) ?? 0) + expense.amountPoisha,
      );

      totalExpensesPoisha += expense.amountPoisha;
    }

    const mealTotals = new Map<string, { lunch: number; dinner: number }>();

    let totalMeals = 0;

    for (const record of mealRecords) {
      const userId = record.userId.toString();

      memberIds.add(userId);

      const totals = mealTotals.get(userId) ?? {
        lunch: 0,
        dinner: 0,
      };

      totals.lunch += record.lunch;
      totals.dinner += record.dinner;

      mealTotals.set(userId, totals);

      totalMeals += record.lunch + record.dinner;
    }

    // Include active members even if they have no records.
    const activeUsers = await this.userModel
      .find({ isActive: true })
      .select('_id')
      .lean()
      .exec();

    for (const user of activeUsers) {
      memberIds.add(user._id.toString());
    }

    if (!Number.isSafeInteger(totalExpensesPoisha)) {
      throw new BadRequestException('Total expenses exceed safe limits');
    }

    if (totalMeals === 0) {
      throw new BadRequestException(
        'Cannot calculate an account without any meals',
      );
    }

    const members = [...memberIds].map((userId) => {
      const meals = mealTotals.get(userId) ?? {
        lunch: 0,
        dinner: 0,
      };

      return {
        userId: new Types.ObjectId(userId),
        totalLunch: meals.lunch,
        totalDinner: meals.dinner,
        totalMeals: meals.lunch + meals.dinner,
        mealBillPoisha: 0,
        bazarContributionPoisha: expenseTotals.get(userId) ?? 0,
        balancePoisha: 0,
      };
    });

    // Calculate proportional meal bills.
    // Distribute remaining poisha so bills equal total expenses exactly.
    const participants = members
      .map((member, index) => ({
        index,
        numerator: totalExpensesPoisha * member.totalMeals,
      }))
      .filter((item) => item.numerator > 0);

    const remainders: {
      index: number;
      remainder: number;
    }[] = [];

    let allocated = 0;

    for (const participant of participants) {
      const share = Math.floor(participant.numerator / totalMeals);

      const remainder = participant.numerator % totalMeals;

      members[participant.index].mealBillPoisha = share;

      allocated += share;

      remainders.push({
        index: participant.index,
        remainder,
      });
    }

    let remaining = totalExpensesPoisha - allocated;

    remainders.sort((a, b) => b.remainder - a.remainder);

    for (let i = 0; i < remaining; i++) {
      members[remainders[i].index].mealBillPoisha += 1;
    }

    for (const member of members) {
      member.balancePoisha =
        member.bazarContributionPoisha - member.mealBillPoisha;
    }

    return {
      monthId: monthObjectId,
      totalExpensesPoisha,
      totalMeals,
      members,
    };
  }

  // Preview: calculate and return without saving.
  async preview(monthId: string) {
    const preview = await this.calculatePreview(monthId);

    const users = await this.userModel
      .find({
        _id: {
          $in: preview.members.map((member) => member.userId),
        },
      })
      .select('_id name email')
      .lean()
      .exec();

    const usersById = new Map(users.map((user) => [user._id.toString(), user]));

    return {
      ...preview,
      members: preview.members.map((member) => ({
        ...member,
        userId: usersById.get(member.userId.toString()) ?? {
          _id: member.userId.toString(),
          name: 'Unknown member',
          email: '',
        },
      })),
    };
  }

  // Finalize: calculate, save the account, and update month status.
  async finalize(monthId: string, finalizedBy: string) {
    if (!Types.ObjectId.isValid(finalizedBy)) {
      throw new BadRequestException('Invalid user ID');
    }

    const preview = await this.calculatePreview(monthId);

    // Change status only if the month is still open.
    const finalizedMonth = await this.monthModel.findOneAndUpdate(
      {
        _id: preview.monthId,
        status: MonthStatus.OPEN,
      },
      {
        $set: { status: MonthStatus.FINALIZED },
      },
      { new: true },
    );

    if (!finalizedMonth) {
      throw new ConflictException('Month has already been finalized');
    }

    try {
      return await this.monthlyAccountModel.create({
        ...preview,
        finalizedAt: new Date(),
        finalizedBy: new Types.ObjectId(finalizedBy),
      });
    } catch (error) {
      // Restore month status if account creation fails.
      await this.monthModel.updateOne(
        {
          _id: preview.monthId,
          status: MonthStatus.FINALIZED,
        },
        {
          $set: { status: MonthStatus.OPEN },
        },
      );

      throw error;
    }
  }

  // Retrieve an already finalized account.
  async findByMonth(monthId: string) {
    if (!Types.ObjectId.isValid(monthId)) {
      throw new BadRequestException('Invalid month ID');
    }

    const account = await this.monthlyAccountModel
      .findOne({ monthId: new Types.ObjectId(monthId) })
      .populate('members.userId', 'name email')
      .populate('finalizedBy', 'name email')
      .lean()
      .exec();

    if (!account) {
      throw new NotFoundException('Monthly account not found');
    }

    return account;
  }
}
