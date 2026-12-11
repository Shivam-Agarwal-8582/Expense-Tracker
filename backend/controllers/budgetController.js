import mongoose from 'mongoose';
import Budget from '../models/Budget.js';
import Expense from '../models/Expense.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { getMonthRange } from '../utils/dateUtils.js';

const getBudgetStatus = (spent, limit) => {
  if (limit <= 0) return spent > 0 ? 'exceeded' : 'ok';
  const pct = (spent / limit) * 100;
  if (pct >= 100) return 'exceeded';
  if (pct >= 80) return 'warning';
  return 'ok';
};

const enrichBudgetWithSpending = async (budgetDoc, userId) => {
  const { start, end } = getMonthRange(budgetDoc.year, budgetDoc.month);
  const uid = new mongoose.Types.ObjectId(userId);

  const expensesAgg = await Expense.aggregate([
    { $match: { userId: uid, date: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: '$category',
        spent: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
  ]);

  const spentByCat = new Map(
    expensesAgg.map((e) => [e._id, { spent: Number(e.spent.toFixed(2)), count: e.count }])
  );
  const totalSpent = Number(
    expensesAgg.reduce((sum, item) => sum + item.spent, 0).toFixed(2)
  );

  const remaining = Number((budgetDoc.totalBudget - totalSpent).toFixed(2));
  const percentage =
    budgetDoc.totalBudget > 0
      ? Number(((totalSpent / budgetDoc.totalBudget) * 100).toFixed(1))
      : totalSpent > 0
      ? 100
      : 0;

  const categoryProgress = (budgetDoc.categoryBudgets || []).map((cb) => {
    const catSpent = spentByCat.get(cb.category)?.spent || 0;
    const catRemaining = Number((cb.limit - catSpent).toFixed(2));
    const catPct =
      cb.limit > 0
        ? Number(((catSpent / cb.limit) * 100).toFixed(1))
        : catSpent > 0
        ? 100
        : 0;
    return {
      category: cb.category,
      limit: cb.limit,
      spent: catSpent,
      remaining: catRemaining,
      percentage: catPct,
      status: getBudgetStatus(catSpent, cb.limit),
    };
  });

  return {
    _id: budgetDoc._id,
    userId: budgetDoc.userId,
    month: budgetDoc.month,
    year: budgetDoc.year,
    totalBudget: budgetDoc.totalBudget,
    categoryBudgets: budgetDoc.categoryBudgets,
    totalSpent,
    remaining,
    percentage,
    status: getBudgetStatus(totalSpent, budgetDoc.totalBudget),
    categoryProgress,
    spentByCategory: Array.from(spentByCat.entries()).map(([category, val]) => ({
      category,
      spent: val.spent,
      count: val.count,
    })),
    createdAt: budgetDoc.createdAt,
    updatedAt: budgetDoc.updatedAt,
  };
};

export const createOrUpsertBudget = asyncHandler(async (req, res) => {
  const { month, year, totalBudget, categoryBudgets = [] } = req.body;

  const m = Number(month);
  const y = Number(year);
  const total = Number(totalBudget);

  if (!m || m < 1 || m > 12 || !y || y < 2000 || y > 2100) {
    throw new AppError('Valid month (1-12) and year are required', 400);
  }

  if (Number.isNaN(total) || total < 0) {
    throw new AppError('Total monthly budget must be a non-negative number', 400);
  }

  const sanitizedCategoryBudgets = Array.isArray(categoryBudgets)
    ? categoryBudgets
        .filter((cb) => cb.category?.trim() && Number(cb.limit) >= 0)
        .map((cb) => ({
          category: cb.category.trim(),
          limit: Number(Number(cb.limit).toFixed(2)),
        }))
    : [];

  const budget = await Budget.findOneAndUpdate(
    { userId: req.user._id, month: m, year: y },
    {
      $set: {
        totalBudget: Number(total.toFixed(2)),
        categoryBudgets: sanitizedCategoryBudgets,
      },
    },
    { new: true, upsert: true, runValidators: true }
  );

  const enriched = await enrichBudgetWithSpending(budget.toObject(), req.user._id);

  res.status(201).json({
    success: true,
    message: 'Budget saved successfully',
    budget: enriched,
  });
});

export const getBudgets = asyncHandler(async (req, res) => {
  const { month, year } = req.query;

  if (month && year) {
    const m = Number(month);
    const y = Number(year);
    const budget = await Budget.findOne({
      userId: req.user._id,
      month: m,
      year: y,
    }).lean();

    if (!budget) {
      // Return spending summary for the month even if no budget has been set yet
      const { start, end } = getMonthRange(y, m);
      const expensesAgg = await Expense.aggregate([
        {
          $match: {
            userId: new mongoose.Types.ObjectId(req.user._id),
            date: { $gte: start, $lte: end },
          },
        },
        {
          $group: {
            _id: '$category',
            spent: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]);
      const totalSpent = Number(
        expensesAgg.reduce((sum, item) => sum + item.spent, 0).toFixed(2)
      );
      return res.status(200).json({
        success: true,
        budget: null,
        monthSpending: {
          month: m,
          year: y,
          totalSpent,
          spentByCategory: expensesAgg.map((e) => ({
            category: e._id,
            spent: Number(e.spent.toFixed(2)),
            count: e.count,
          })),
        },
      });
    }

    const enriched = await enrichBudgetWithSpending(budget, req.user._id);
    return res.status(200).json({
      success: true,
      budget: enriched,
    });
  }

  const budgets = await Budget.find({ userId: req.user._id })
    .sort({ year: -1, month: -1 })
    .lean();

  const enrichedBudgets = await Promise.all(
    budgets.map((b) => enrichBudgetWithSpending(b, req.user._id))
  );

  res.status(200).json({
    success: true,
    count: enrichedBudgets.length,
    budgets: enrichedBudgets,
  });
});

export const updateBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!budget) {
    throw new AppError('Budget not found', 404);
  }

  const { totalBudget, categoryBudgets } = req.body;

  if (totalBudget !== undefined) {
    const total = Number(totalBudget);
    if (Number.isNaN(total) || total < 0) {
      throw new AppError('Total monthly budget must be non-negative', 400);
    }
    budget.totalBudget = Number(total.toFixed(2));
  }

  if (categoryBudgets !== undefined) {
    budget.categoryBudgets = Array.isArray(categoryBudgets)
      ? categoryBudgets
          .filter((cb) => cb.category?.trim() && Number(cb.limit) >= 0)
          .map((cb) => ({
            category: cb.category.trim(),
            limit: Number(Number(cb.limit).toFixed(2)),
          }))
      : [];
  }

  await budget.save();
  const enriched = await enrichBudgetWithSpending(budget.toObject(), req.user._id);

  res.status(200).json({
    success: true,
    message: 'Budget updated successfully',
    budget: enriched,
  });
});

export const deleteBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!budget) {
    throw new AppError('Budget not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Budget deleted successfully',
    id: req.params.id,
  });
});
