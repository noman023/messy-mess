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

import { ExpensesService } from './expenses.service.js';
import { CreateExpenseDto } from './dto/create-expense.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { UpdateExpenseDto } from './dto/update-expense.dto.js';

import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface.js';

@Controller('expenses')
@UseGuards(JwtAuthGuard)
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  create(@Body() dto: CreateExpenseDto, @Req() req: AuthenticatedRequest) {
    return this.expensesService.create(dto, req.user.userId, req.user.role);
  }

  @Get()
  findByMonth(@Query('monthId') monthId: string) {
    return this.expensesService.findByMonth(monthId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateExpenseDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.expensesService.update(id, dto, req.user.userId, req.user.role);
  }
}
