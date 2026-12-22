import './config/env.js';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';

const email = String(process.env.INITIAL_ADMIN_EMAIL || '').trim().toLowerCase();
const password = String(process.env.INITIAL_ADMIN_PASSWORD || '');
const name = String(process.env.INITIAL_ADMIN_NAME || 'System Administrator').trim();
const resetPassword = process.argv.includes('--reset-password');

if (!process.env.MONGO_URI) throw new Error('MONGO_URI must be configured before seeding.');
if (!email || !password || password.length < 16) {
  throw new Error('Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD (at least 16 characters) in the server environment before running the seed command.');
}

await mongoose.connect(process.env.MONGO_URI);
try {
  const existing = await User.findOne({ email });
  if (!existing) {
    await User.create({ name, email, password: await bcrypt.hash(password, 12), role: 'admin' });
    console.log(`Initial administrator created for ${email}.`);
  } else if (resetPassword) {
    if (existing.role !== 'admin') {
      throw new Error('The configured administrator email belongs to a non-admin account.');
    }

    existing.password = await bcrypt.hash(password, 12);
    await existing.save();
    console.log('Initial administrator password reset.');
  } else {
    console.log(`Administrator account ${email} already exists; no changes made.`);
  }
} finally {
  await mongoose.disconnect();
}
