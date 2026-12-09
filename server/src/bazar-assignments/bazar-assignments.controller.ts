import { Body, Controller, Post, UseGuards } from '@nestjs/common';

import { BazarAssignmentsService } from './bazar-assignments.service.js';
import { GenerateAssignmentsDto } from './dto/generate-assignments.dto.js';

import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';

@Controller('bazar-assignments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BazarAssignmentsController {
  constructor(
    private readonly bazarAssignmentsService: BazarAssignmentsService,
  ) {}

  @Post('generate')
  @Roles(UserRole.ADMIN)
  generate(@Body() dto: GenerateAssignmentsDto) {
    return this.bazarAssignmentsService.generate(dto.monthId);
  }
}
