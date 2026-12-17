import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true })
export class Expense {
  @Prop({
    type: Types.ObjectId,
    ref: 'Month',
    required: true,
  })
  monthId!: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'BazarAssignment',
    required: true,
  })
  assignmentId!: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  paidBy!: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  createdBy!: Types.ObjectId;

  @Prop({
    type: String,
    required: true,
    match: /^\d{4}-\d{2}-\d{2}$/,
  })
  date!: string;

  @Prop({
    type: String,
    required: true,
    trim: true,
  })
  description!: string;

  @Prop({
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isInteger,
      message: 'Expense amount must be an integer number of poisha',
    },
  })
  amountPoisha!: number;
}

export const ExpenseSchema = SchemaFactory.createForClass(Expense);

ExpenseSchema.index({ monthId: 1, date: 1 });
