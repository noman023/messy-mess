import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
  Delete,
} from '@nestjs/common';

import { MonthsService } from './months.service.js';
import { CreateMonthDto } from './dto/create-month.dto.js';

import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';

import { GrantBazarPermissionDto } from './dto/grant-bazar-permission.dto.js';

@Controller('months')
@UseGuards(JwtAuthGuard)
export class MonthsController {
  constructor(private readonly monthsService: MonthsService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  create(@Body() createMonthDto: CreateMonthDto) {
    return this.monthsService.create(createMonthDto.year, createMonthDto.month);
  }

  @Get()
  findAll() {
    return this.monthsService.findAll();
  }

  @Get('next-suggestion')
  getNextSuggestion() {
    return this.monthsService.getNextSuggestion();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.monthsService.findOne(id);
  }

  @Post(':monthId/bazar-permission')
  @Roles(UserRole.ADMIN)
  grantBazarPermission(
    @Param('monthId') monthId: string,
    @Body() dto: GrantBazarPermissionDto,
  ) {
    return this.monthsService.grantBazarPermission(monthId, dto.userId);
  }

  @Delete(':monthId/bazar-permission')
  @Roles(UserRole.ADMIN)
  revokeBazarPermission(@Param('monthId') monthId: string) {
    return this.monthsService.revokeBazarPermission(monthId);
  }
}
