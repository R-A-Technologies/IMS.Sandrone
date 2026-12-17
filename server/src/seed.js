import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
await mongoose.connect(process.env.MONGO_URI);
const email = 'admin@saandrone.local';
if (!await User.findOne({ email })) {
  await User.create({ name: 'System Admin', email, password: await bcrypt.hash('Admin@12345', 12), role: 'admin' });
  console.log('Seed admin created:', email);
} else console.log('Seed admin already exists');
await mongoose.disconnect();
