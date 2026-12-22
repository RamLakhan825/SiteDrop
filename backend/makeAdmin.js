import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from './db.js';
import { User } from './models.js';

const { ADMIN_PHONE, ADMIN_PASSWORD } = process.env;
if (!/^\d{10}$/.test(ADMIN_PHONE ?? '') || !ADMIN_PASSWORD) throw new Error('Set ADMIN_PHONE and ADMIN_PASSWORD in .env');

await connectDB();
await User.findOneAndUpdate(
  { phone: ADMIN_PHONE },
  { $set: { passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10), isAdmin: true }, $setOnInsert: { name: 'Admin' } },
  { upsert: true }
);
console.log('Admin ready:', ADMIN_PHONE);
await mongoose.disconnect();