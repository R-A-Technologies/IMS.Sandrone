
import mongoose from 'mongoose';
import './env.js';

export function getMongoUri() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;

  if (!uri) {
    throw new Error('Set MONGODB_URI in server/.env (MONGO_URI is also supported).');
  }

  let parsedUri;
  try {
    parsedUri = new URL(uri);
  } catch {
    throw new Error('The MongoDB connection string is invalid. Check its URI format and credentials.');
  }

  if (!['mongodb:', 'mongodb+srv:'].includes(parsedUri.protocol)) {
    throw new Error('The MongoDB connection string must start with mongodb:// or mongodb+srv://.');
  }

  return uri;
}

export default async function connectDB() {
  await mongoose.connect(getMongoUri(), {
    serverSelectionTimeoutMS: 10000
  });

  console.log('MongoDB connected successfully');
  return mongoose.connection;
}
