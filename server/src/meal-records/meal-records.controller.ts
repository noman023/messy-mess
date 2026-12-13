import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { MealRecordsService } from './meal-records.service.js';
import { CreateMealRecordDto } from './dto/create-meal-record.dto.js';
import { UpdateMealRecordDto } from './dto/update-meal-record.dto.js';

import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';

import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface.js';

@Controller('meal-records')
@UseGuards(JwtAuthGuard)
export class MealRecordsController {
  constructor(private readonly mealRecordsService: MealRecordsService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  create(@Body() dto: CreateMealRecordDto, @Req() req: AuthenticatedRequest) {
    return this.mealRecordsService.create(dto, req.user.userId);
  }

  @Get()
  findByMonth(@Query('monthId') monthId: string) {
    return this.mealRecordsService.findByMonth(monthId);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateMealRecordDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.mealRecordsService.update(id, dto, req.user.userId);
  }
}
