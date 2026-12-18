import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';

dotenv.config();

const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim();
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
if (!email || !email.includes('@') || email.length > 254) {
  throw new Error('Set a valid BOOTSTRAP_ADMIN_EMAIL.');
}
if (!name || name.length < 2 || name.length > 100) {
  throw new Error('Set a BOOTSTRAP_ADMIN_NAME between 2 and 100 characters.');
}
if (!password || password.length < 16 || Buffer.byteLength(password, 'utf8') > 72) {
  throw new Error(
    'Set a BOOTSTRAP_ADMIN_PASSWORD with at least 16 characters and at most 72 UTF-8 bytes.',
  );
}

try {
  await mongoose.connect(process.env.MONGODB_URI, {
    maxPoolSize: 2,
    serverSelectionTimeoutMS: 10_000,
  });

  if (await User.exists({ email })) {
    throw new Error(`An account already exists for ${email}; no changes were made.`);
  }

  await User.create({
    email,
    name,
    role: 'admin',
    passwordHash: await bcrypt.hash(password, 12),
  });
  console.log(
    `Created the initial admin account for ${email}. Remove bootstrap secrets from the shell.`,
  );
} finally {
  await mongoose.disconnect();
}
