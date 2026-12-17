import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export enum MonthStatus {
  OPEN = 'open',
  FINALIZED = 'finalized',
}

@Schema({ timestamps: true })
export class Month {
  @Prop({ type: Number, required: true, min: 2000 })
  year!: number;

  @Prop({ type: Number, required: true, min: 1, max: 12 })
  month!: number;

  @Prop({
    type: String,
    required: true,
    match: /^\d{4}-\d{2}-\d{2}$/,
  })
  startDate!: string;

  @Prop({
    type: String,
    required: true,
    match: /^\d{4}-\d{2}-\d{2}$/,
  })
  endDate!: string;

  @Prop({
    type: String,
    enum: MonthStatus,
    default: MonthStatus.OPEN,
  })
  status!: MonthStatus;
}

export const MonthSchema = SchemaFactory.createForClass(Month);

MonthSchema.index({ year: 1, month: 1 }, { unique: true });
