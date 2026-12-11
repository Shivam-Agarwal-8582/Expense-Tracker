import dotenv from 'dotenv';

dotenv.config();

export const env = {
  PORT: process.env.PORT || 5001,
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/expense_tracker',
  JWT_SECRET: process.env.JWT_SECRET || 'expense_tracker_dev_secret_2026',
  JWT_EXPIRE: process.env.JWT_EXPIRE || '7d',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  NODE_ENV: process.env.NODE_ENV || 'development',
};
