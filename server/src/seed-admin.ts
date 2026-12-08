import 'dotenv/config';
import mongoose from 'mongoose';
import { hash } from 'bcryptjs';

import { User, UserSchema, UserRole } from './users/schemas/user.schema.js';

async function seedAdmin() {
  const { MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

  if (!MONGODB_URI || !ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Missing required environment variables.');
  }

  await mongoose.connect(MONGODB_URI);

  const UserModel =
    mongoose.models.User || mongoose.model(User.name, UserSchema);

  const email = ADMIN_EMAIL.trim().toLowerCase();

  const existingAdmin = await UserModel.findOne({
    role: UserRole.ADMIN,
  });

  if (existingAdmin) {
    console.log('An admin account already exists. Nothing to do.');
    return;
  }

  const existingUser = await UserModel.findOne({ email });

  if (existingUser) {
    throw new Error('This email already belongs to another user.');
  }

  const passwordHash = await hash(ADMIN_PASSWORD, 12);

  await UserModel.create({
    name: ADMIN_NAME.trim(),
    email,
    password: passwordHash,
    role: UserRole.ADMIN,
  });

  console.log('Initial admin created successfully.');
}

seedAdmin()
  .catch((error) => {
    console.error('Admin seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
