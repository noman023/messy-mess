import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ timestamps: true })
export class BazarAssignment {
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
  startDate!: string;

  @Prop({
    type: String,
    required: true,
    match: /^\d{4}-\d{2}-\d{2}$/,
  })
  endDate!: string;

  @Prop({ type: Number, required: true, min: 1 })
  drawPosition!: number;
}

export const BazarAssignmentSchema =
  SchemaFactory.createForClass(BazarAssignment);

BazarAssignmentSchema.index({ monthId: 1, userId: 1 }, { unique: true });
