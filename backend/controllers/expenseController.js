import Expense, { PAYMENT_METHODS } from '../models/Expense.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import {
  getDayEnd,
  getDayStart,
  getMonthRange,
  parseDateOnly,
} from '../utils/dateUtils.js';

export const createExpense = asyncHandler(async (req, res) => {
  const { title, amount, category, description, date, paymentMethod, clientRequestId } = req.body;

  if (clientRequestId?.trim()) {
    const existing = await Expense.findOne({
      userId: req.user._id,
      clientRequestId: clientRequestId.trim(),
    });
    if (existing) {
      return res.status(200).json({
        success: true,
        message: 'Expense already synced',
        expense: existing,
        deduplicated: true,
      });
    }
  }

  if (!title?.trim()) {
    throw new AppError('Expense title is required', 400);
  }

  const numericAmount = Number(amount);
  if (Number.isNaN(numericAmount) || numericAmount <= 0) {
    throw new AppError('Amount must be a positive number', 400);
  }

  if (!category?.trim()) {
    throw new AppError('Category is required', 400);
  }

  const parsedDate = parseDateOnly(date);
  if (!parsedDate) {
    throw new AppError('Please provide a valid date (YYYY-MM-DD)', 400);
  }

  const method = paymentMethod || 'UPI';
  if (!PAYMENT_METHODS.includes(method)) {
    throw new AppError(`Payment method must be one of: ${PAYMENT_METHODS.join(', ')}`, 400);
  }

  const expense = await Expense.create({
    userId: req.user._id,
    title: title.trim(),
    amount: Number(numericAmount.toFixed(2)),
    category: category.trim(),
    description: description ? description.trim() : '',
    date: parsedDate,
    paymentMethod: method,
    ...(clientRequestId?.trim() && { clientRequestId: clientRequestId.trim() }),
  });

  res.status(201).json({
    success: true,
    message: 'Expense recorded successfully',
    expense,
  });
});

export const getExpenses = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    paymentMethod,
    startDate,
    endDate,
    month,
    year,
    sort = 'newest',
  } = req.query;

  const filter = { userId: req.user._id };

  if (search?.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { title: { $regex: escaped, $options: 'i' } },
      { description: { $regex: escaped, $options: 'i' } },
    ];
  }

  if (category && category !== 'all') {
    filter.category = category;
  }

  if (paymentMethod && paymentMethod !== 'all') {
    filter.paymentMethod = paymentMethod;
  }

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) {
      const s = getDayStart(startDate);
      if (!s) throw new AppError('Invalid startDate format', 400);
      filter.date.$gte = s;
    }
    if (endDate) {
      const e = getDayEnd(endDate);
      if (!e) throw new AppError('Invalid endDate format', 400);
      filter.date.$lte = e;
    }
  } else if (month && year) {
    const { start, end } = getMonthRange(Number(year), Number(month));
    filter.date = { $gte: start, $lte: end };
  } else if (year) {
    const y = Number(year);
    filter.date = {
      $gte: new Date(Date.UTC(y, 0, 1, 0, 0, 0, 0)),
      $lte: new Date(Date.UTC(y, 11, 31, 23, 59, 59, 999)),
    };
  }

  const sortMap = {
    newest: { date: -1, createdAt: -1 },
    oldest: { date: 1, createdAt: 1 },
    highest: { amount: -1, date: -1 },
    lowest: { amount: 1, date: -1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const expenses = await Expense.find(filter).sort(sortOption).lean();

  const totalAmount = Number(
    expenses.reduce((sum, item) => sum + item.amount, 0).toFixed(2)
  );

  res.status(200).json({
    success: true,
    count: expenses.length,
    totalAmount,
    expenses,
  });
});

export const getExpenseById = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!expense) {
    throw new AppError('Expense not found', 404);
  }

  res.status(200).json({
    success: true,
    expense,
  });
});

export const updateExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!expense) {
    throw new AppError('Expense not found', 404);
  }

  const { title, amount, category, description, date, paymentMethod } = req.body;

  if (title !== undefined) {
    if (!title.trim()) throw new AppError('Expense title cannot be empty', 400);
    expense.title = title.trim();
  }

  if (amount !== undefined) {
    const numericAmount = Number(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      throw new AppError('Amount must be a positive number', 400);
    }
    expense.amount = Number(numericAmount.toFixed(2));
  }

  if (category !== undefined) {
    if (!category.trim()) throw new AppError('Category cannot be empty', 400);
    expense.category = category.trim();
  }

  if (description !== undefined) {
    expense.description = description.trim();
  }

  if (date !== undefined) {
    const parsedDate = parseDateOnly(date);
    if (!parsedDate) throw new AppError('Please provide a valid date (YYYY-MM-DD)', 400);
    expense.date = parsedDate;
  }

  if (paymentMethod !== undefined) {
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      throw new AppError(`Payment method must be one of: ${PAYMENT_METHODS.join(', ')}`, 400);
    }
    expense.paymentMethod = paymentMethod;
  }

  await expense.save();

  res.status(200).json({
    success: true,
    message: 'Expense updated successfully',
    expense,
  });
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!expense) {
    throw new AppError('Expense not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Expense deleted successfully',
    id: req.params.id,
  });
});
