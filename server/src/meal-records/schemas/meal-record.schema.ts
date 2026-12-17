import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true })
export class MealRecord {
  @Prop({
    type: Types.ObjectId,
    ref: 'Month',
    required: true,
  })
  monthId!: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  userId!: Types.ObjectId;

  @Prop({
    type: String,
    required: true,
    match: /^\d{4}-\d{2}-\d{2}$/,
  })
  date!: string;

  @Prop({
    type: Number,
    required: true,
    min: 0,
    default: 0,
    validate: {
      validator: Number.isInteger,
      message: 'Lunch count must be an integer',
    },
  })
  lunch!: number;

  @Prop({
    type: Number,
    required: true,
    min: 0,
    default: 0,
    validate: {
      validator: Number.isInteger,
      message: 'Dinner count must be an integer',
    },
  })
  dinner!: number;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
  })
  createdBy!: Types.ObjectId;

  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    default: null,
  })
  updatedBy!: Types.ObjectId | null;
}

export const MealRecordSchema = SchemaFactory.createForClass(MealRecord);

MealRecordSchema.index({ monthId: 1, userId: 1, date: 1 }, { unique: true });
