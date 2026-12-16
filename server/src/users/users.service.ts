import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { hash } from 'bcryptjs';

import { User, UserDocument, UserRole } from './schemas/user.schema.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
  ) {}

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.trim().toLowerCase() }).exec();
  }

  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.trim().toLowerCase() })
      .select('+password')
      .exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }

  async findByIdWithRefreshTokenHash(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).select('+refreshTokenHash').exec();
  }

  async findActiveUsers() {
    return this.userModel
      .find({ isActive: true })
      .select('_id name role')
      .sort({ createdAt: 1 })
      .exec();
  }

  async createMember(name: string, email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await this.userModel
      .findOne({ email: normalizedEmail })
      .exec();

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    await this.ensureAvailableSeat();

    const passwordHash = await hash(password, 12);

    try {
      const user = await this.userModel.create({
        name: name.trim(),
        email: normalizedEmail,
        password: passwordHash,
        role: UserRole.MEMBER,
        isActive: true,
      });

      // Never return the password hash to the client.
      return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      };
    } catch (error) {
      // Handle duplicate email if two requests arrive simultaneously.
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 11000
      ) {
        throw new ConflictException('Email already exists');
      }

      throw error;
    }
  }

  // List all member accounts, including inactive members.
  async findAllMembers() {
    return (
      this.userModel
        // .find({ role: UserRole.MEMBER })
        .find()
        .select('_id name email role isActive createdAt')
        .sort({ createdAt: 1 })
        .lean()
        .exec()
    );
  }

  // Check the total number of active occupants, including admin.
  private async ensureAvailableSeat() {
    const activeCount = await this.userModel.countDocuments({
      isActive: true,
    });

    if (activeCount >= 10) {
      throw new ConflictException('Mess is already full');
    }
  }

  async deactivateMember(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user ID');
    }

    const user = await this.userModel.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role !== UserRole.MEMBER) {
      throw new BadRequestException('Only member accounts can be deactivated');
    }

    if (!user.isActive) {
      throw new BadRequestException('Member is already inactive');
    }

    user.isActive = false;
    await user.save();

    return {
      id: user._id.toString(),
      name: user.name,
      isActive: user.isActive,
    };
  }

  async activateMember(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid user ID');
    }

    const user = await this.userModel.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.role !== UserRole.MEMBER) {
      throw new BadRequestException('Only member accounts can be activated');
    }

    if (user.isActive) {
      throw new BadRequestException('Member is already active');
    }

    await this.ensureAvailableSeat();

    user.isActive = true;
    await user.save();

    return {
      id: user._id.toString(),
      name: user.name,
      isActive: user.isActive,
    };
  }
}
