import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ _id: false })
export class MemberMonthlySummary {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  userId!: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  totalLunch!: number;

  @Prop({ required: true, min: 0 })
  totalDinner!: number;

  @Prop({ required: true, min: 0 })
  totalMeals!: number;

  @Prop({ required: true, min: 0 })
  mealBillPoisha!: number;

  @Prop({ required: true, min: 0 })
  bazarContributionPoisha!: number;

  @Prop({ required: true })
  balancePoisha!: number;
}

export const MemberMonthlySummarySchema =
  SchemaFactory.createForClass(MemberMonthlySummary);

@Schema({ timestamps: true })
export class MonthlyAccount {
  @Prop({
    type: Types.ObjectId,
    ref: 'Month',
    required: true,
  })
  monthId!: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  totalExpensesPoisha!: number;

  @Prop({ required: true, min: 0 })
  totalMeals!: number;

  @Prop({
    type: [MemberMonthlySummarySchema],
    default: [],
  })
  members!: MemberMonthlySummary[];

  @Prop({ required: true })
  finalizedAt!: Date;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  finalizedBy!: Types.ObjectId;
}

export const MonthlyAccountSchema =
  SchemaFactory.createForClass(MonthlyAccount);

MonthlyAccountSchema.index({ monthId: 1 }, { unique: true });
