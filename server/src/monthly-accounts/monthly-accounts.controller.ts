import { Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';

import { MonthlyAccountsService } from './monthly-accounts.service.js';

import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { UserRole } from '../users/schemas/user.schema.js';

import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface.js';

@Controller('monthly-accounts')
@UseGuards(JwtAuthGuard)
export class MonthlyAccountsController {
  constructor(
    private readonly monthlyAccountsService: MonthlyAccountsService,
  ) {}

  @Get(':monthId/preview')
  preview(@Param('monthId') monthId: string) {
    return this.monthlyAccountsService.preview(monthId);
  }

  @Post(':monthId/finalize')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN)
  finalize(
    @Param('monthId') monthId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.monthlyAccountsService.finalize(monthId, req.user.userId);
  }

  @Get(':monthId')
  findByMonth(@Param('monthId') monthId: string) {
    return this.monthlyAccountsService.findByMonth(monthId);
  }
}
