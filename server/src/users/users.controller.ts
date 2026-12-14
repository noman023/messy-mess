import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { UserRole } from './schemas/user.schema.js';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAllMembers() {
    return this.usersService.findAllMembers();
  }

  @Get('active-users')
  findActiveUsers() {
    return this.usersService.findActiveUsers();
  }

  @Post()
  createMember(@Body() dto: CreateUserDto) {
    return this.usersService.createMember(dto.name, dto.email, dto.password);
  }

  @Patch(':id/deactivate')
  deactivateMember(@Param('id') id: string) {
    return this.usersService.deactivateMember(id);
  }

  @Patch(':id/activate')
  activateMember(@Param('id') id: string) {
    return this.usersService.activateMember(id);
  }
}
