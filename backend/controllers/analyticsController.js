import { asyncHandler, AppError } from '../utils/AppError.js';
import {
  getCategoryAnalytics,
  getDailyAnalytics,
  getDashboardAnalytics,
  getMonthlyReport,
  getWeeklyAnalytics,
  getYearlyReport,
} from '../services/analyticsService.js';

export const dashboard = asyncHandler(async (req, res) => {
  const data = await getDashboardAnalytics(req.user._id, req.query.today);
  res.status(200).json({ success: true, ...data });
});

export const daily = asyncHandler(async (req, res) => {
  const data = await getDailyAnalytics(req.user._id, req.query);
  res.status(200).json({ success: true, days: data });
});

export const weekly = asyncHandler(async (req, res) => {
  const data = await getWeeklyAnalytics(req.user._id, req.query.today);
  res.status(200).json({ success: true, ...data });
});

export const monthly = asyncHandler(async (req, res) => {
  const now = new Date();
  const month = Number(req.query.month) || now.getUTCMonth() + 1;
  const year = Number(req.query.year) || now.getUTCFullYear();

  if (month < 1 || month > 12 || year < 2000 || year > 2100) {
    throw new AppError('Please provide valid month (1-12) and year', 400);
  }

  const data = await getMonthlyReport(req.user._id, month, year);
  res.status(200).json({ success: true, ...data });
});

export const yearly = asyncHandler(async (req, res) => {
  const now = new Date();
  const year = Number(req.query.year) || now.getUTCFullYear();

  if (year < 2000 || year > 2100) {
    throw new AppError('Please provide a valid year', 400);
  }

  const data = await getYearlyReport(req.user._id, year);
  res.status(200).json({ success: true, ...data });
});

export const category = asyncHandler(async (req, res) => {
  const data = await getCategoryAnalytics(req.user._id, req.query);
  res.status(200).json({ success: true, ...data });
});
