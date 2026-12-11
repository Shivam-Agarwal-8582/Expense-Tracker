import mongoose from 'mongoose';
import Expense from '../models/Expense.js';
import Category from '../models/Category.js';
import {
  getCurrentWeekRange,
  getDayEnd,
  getDayStart,
  getLastNDays,
  getMonthRange,
  getTodayString,
  getYearRange,
} from '../utils/dateUtils.js';

const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const WEEKDAY_SHORT_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const FALLBACK_COLORS = [
  '#4F46E5', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444',
  '#06B6D4', '#EC4899', '#3B82F6', '#14B8A6', '#F97316',
  '#6366F1', '#64748B',
];

const getCategoryColorMap = async (userId) => {
  const categories = await Category.find({ userId }).lean();
  const map = new Map();
  categories.forEach((cat) => {
    map.set(cat.name, cat.color);
  });
  return map;
};

const attachColorsAndPercentages = (items, colorMap, total) => {
  return items.map((item, idx) => ({
    category: item._id,
    total: Number(item.total.toFixed(2)),
    count: item.count,
    percentage: total > 0 ? Number(((item.total / total) * 100).toFixed(1)) : 0,
    color: colorMap.get(item._id) || FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
  }));
};

const sumExpensesInRange = async (uid, start, end) => {
  const [res] = await Expense.aggregate([
    { $match: { userId: uid, date: { $gte: start, $lte: end } } },
    { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);
  return {
    total: Number((res?.total || 0).toFixed(2)),
    count: res?.count || 0,
  };
};

export const getDashboardAnalytics = async (userId, clientToday) => {
  const uid = new mongoose.Types.ObjectId(userId);
  const todayStr = getTodayString(clientToday);
  const [yearNum, monthNum] = todayStr.split('-').map(Number);

  const todayStart = getDayStart(todayStr);
  const todayEnd = getDayEnd(todayStr);
  const { start: monthStart, end: monthEnd, daysInMonth } = getMonthRange(yearNum, monthNum);
  const { start: weekStart, end: weekEnd, dates: weekDates } = getCurrentWeekRange(todayStr);
  const { start: yearStart, end: yearEnd } = getYearRange(yearNum);

  const [
    monthSummary,
    todaySummary,
    weekSummary,
    highestMonthExpense,
    totalCount,
    monthlyYearAgg,
    weeklyDailyAgg,
    monthDailyAgg,
    monthCategoryAgg,
    recentTransactions,
    colorMap,
  ] = await Promise.all([
    sumExpensesInRange(uid, monthStart, monthEnd),
    sumExpensesInRange(uid, todayStart, todayEnd),
    sumExpensesInRange(uid, weekStart, weekEnd),
    Expense.findOne({ userId: uid, date: { $gte: monthStart, $lte: monthEnd } })
      .sort({ amount: -1, date: -1 })
      .lean(),
    Expense.countDocuments({ userId: uid }),
    Expense.aggregate([
      { $match: { userId: uid, date: { $gte: yearStart, $lte: yearEnd } } },
      {
        $group: {
          _id: { $month: '$date' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Expense.aggregate([
      { $match: { userId: uid, date: { $gte: weekStart, $lte: weekEnd } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Expense.aggregate([
      { $match: { userId: uid, date: { $gte: monthStart, $lte: monthEnd } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Expense.aggregate([
      { $match: { userId: uid, date: { $gte: monthStart, $lte: monthEnd } } },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]),
    Expense.find({ userId: uid })
      .sort({ date: -1, createdAt: -1 })
      .limit(8)
      .lean(),
    getCategoryColorMap(uid),
  ]);

  const totalThisMonth = monthSummary.total;
  const monthTransactionCount = monthSummary.count;
  const totalToday = todaySummary.total;
  const todayTransactionCount = todaySummary.count;
  const totalThisWeek = weekSummary.total;
  const weekTransactionCount = weekSummary.count;

  // Build 12-month overview for current year
  const monthMap = new Map(monthlyYearAgg.map((m) => [m._id, m]));
  const monthlyOverview = MONTH_SHORT_NAMES.map((label, index) => {
    const m = monthMap.get(index + 1);
    return {
      month: index + 1,
      label,
      total: Number((m?.total || 0).toFixed(2)),
      count: m?.count || 0,
    };
  });

  // Build 7-day weekly analysis (Mon-Sun)
  const weekMap = new Map(weeklyDailyAgg.map((d) => [d._id, d]));
  const weeklyAnalysis = weekDates.map((dateStr) => {
    const dt = new Date(`${dateStr}T12:00:00.000Z`);
    const dayLabel = WEEKDAY_SHORT_NAMES[dt.getUTCDay()];
    const item = weekMap.get(dateStr);
    return {
      date: dateStr,
      label: dayLabel,
      total: Number((item?.total || 0).toFixed(2)),
      count: item?.count || 0,
    };
  });

  // Build daily spending trends for every day of current month
  const dailyMap = new Map(monthDailyAgg.map((d) => [d._id, d]));
  const dailyTrends = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const mm = String(monthNum).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const dateStr = `${yearNum}-${mm}-${dd}`;
    const item = dailyMap.get(dateStr);
    dailyTrends.push({
      day,
      date: dateStr,
      label: `${day} ${MONTH_SHORT_NAMES[monthNum - 1]}`,
      total: Number((item?.total || 0).toFixed(2)),
      count: item?.count || 0,
    });
  }

  const categoryDistribution = attachColorsAndPercentages(
    monthCategoryAgg,
    colorMap,
    totalThisMonth
  );

  return {
    today: todayStr,
    currentMonth: monthNum,
    currentYear: yearNum,
    summary: {
      totalThisMonth,
      monthTransactionCount,
      totalToday,
      todayTransactionCount,
      totalThisWeek,
      weekTransactionCount,
      totalTransactions: totalCount,
      highestExpenseThisMonth: highestMonthExpense
        ? {
            _id: highestMonthExpense._id,
            title: highestMonthExpense.title,
            amount: highestMonthExpense.amount,
            category: highestMonthExpense.category,
            date: highestMonthExpense.date,
          }
        : null,
    },
    charts: {
      monthlyOverview,
      weeklyAnalysis,
      categoryDistribution,
      dailyTrends,
    },
    recentTransactions,
  };
};

export const getDailyAnalytics = async (userId, { startDate, endDate, month, year, today }) => {
  const uid = new mongoose.Types.ObjectId(userId);
  let start;
  let end;

  if (startDate && endDate) {
    start = getDayStart(startDate);
    end = getDayEnd(endDate);
  } else if (month && year) {
    ({ start, end } = getMonthRange(Number(year), Number(month)));
  } else {
    const todayStr = getTodayString(today);
    ({ start, end } = getLastNDays(todayStr, 30));
  }

  const dailyAgg = await Expense.aggregate([
    { $match: { userId: uid, date: { $gte: start, $lte: end } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return dailyAgg.map((d) => ({
    date: d._id,
    total: Number(d.total.toFixed(2)),
    count: d.count,
  }));
};

export const getWeeklyAnalytics = async (userId, clientToday) => {
  const uid = new mongoose.Types.ObjectId(userId);
  const todayStr = getTodayString(clientToday);
  const currentWeek = getCurrentWeekRange(todayStr);

  const agg = await Expense.aggregate([
    { $match: { userId: uid, date: { $gte: currentWeek.start, $lte: currentWeek.end } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
  ]);

  const map = new Map(agg.map((item) => [item._id, item]));
  const days = currentWeek.dates.map((dateStr) => {
    const dt = new Date(`${dateStr}T12:00:00.000Z`);
    const item = map.get(dateStr);
    return {
      date: dateStr,
      label: WEEKDAY_SHORT_NAMES[dt.getUTCDay()],
      total: Number((item?.total || 0).toFixed(2)),
      count: item?.count || 0,
    };
  });

  const totalSpent = Number(days.reduce((sum, d) => sum + d.total, 0).toFixed(2));
  const transactionCount = days.reduce((sum, d) => sum + d.count, 0);

  return {
    startDate: currentWeek.dates[0],
    endDate: currentWeek.dates[6],
    totalSpent,
    transactionCount,
    days,
  };
};

export const getMonthlyReport = async (userId, month, year) => {
  const uid = new mongoose.Types.ObjectId(userId);
  const m = Number(month);
  const y = Number(year);
  const { start, end, daysInMonth } = getMonthRange(y, m);

  const [expenses, categoryAgg, colorMap] = await Promise.all([
    Expense.find({ userId: uid, date: { $gte: start, $lte: end } })
      .sort({ date: -1, createdAt: -1 })
      .lean(),
    Expense.aggregate([
      { $match: { userId: uid, date: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]),
    getCategoryColorMap(uid),
  ]);

  // Group expenses by date string
  const dayTotalsMap = new Map();
  const dateGroupsMap = new Map();

  expenses.forEach((exp) => {
    const dateStr = new Date(exp.date).toISOString().slice(0, 10);
    const currentTotal = dayTotalsMap.get(dateStr) || { total: 0, count: 0 };
    currentTotal.total += exp.amount;
    currentTotal.count += 1;
    dayTotalsMap.set(dateStr, currentTotal);

    if (!dateGroupsMap.has(dateStr)) {
      dateGroupsMap.set(dateStr, { date: dateStr, total: 0, count: 0, expenses: [] });
    }
    const group = dateGroupsMap.get(dateStr);
    group.total += exp.amount;
    group.count += 1;
    group.expenses.push(exp);
  });

  const totalSpending = Number(
    expenses.reduce((sum, exp) => sum + exp.amount, 0).toFixed(2)
  );
  const transactionCount = expenses.length;
  const averageDailySpending = Number((totalSpending / daysInMonth).toFixed(2));

  // Build full daily breakdown 1..daysInMonth
  const dailyBreakdown = [];
  let highestSpendingDay = null;
  let lowestSpendingDay = null;

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const info = dayTotalsMap.get(dateStr);
    const total = Number((info?.total || 0).toFixed(2));
    const count = info?.count || 0;

    dailyBreakdown.push({
      day,
      date: dateStr,
      label: `${day} ${MONTH_SHORT_NAMES[m - 1]}`,
      total,
      count,
    });

    if (count > 0) {
      if (!highestSpendingDay || total > highestSpendingDay.total) {
        highestSpendingDay = { date: dateStr, total, count };
      }
      if (!lowestSpendingDay || total < lowestSpendingDay.total) {
        lowestSpendingDay = { date: dateStr, total, count };
      }
    }
  }

  const activeDaysCount = dayTotalsMap.size;
  const averageActiveDaySpending =
    activeDaysCount > 0 ? Number((totalSpending / activeDaysCount).toFixed(2)) : 0;

  const categoryBreakdown = attachColorsAndPercentages(
    categoryAgg,
    colorMap,
    totalSpending
  );

  // Most-used category (by frequency, tie-break by total)
  let mostUsedCategory = null;
  if (categoryBreakdown.length > 0) {
    const sortedByCount = [...categoryBreakdown].sort(
      (a, b) => b.count - a.count || b.total - a.total
    );
    mostUsedCategory = sortedByCount[0];
  }

  const dateGroups = Array.from(dateGroupsMap.values())
    .map((g) => ({
      ...g,
      total: Number(g.total.toFixed(2)),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  return {
    month: m,
    year: y,
    daysInMonth,
    totalSpending,
    transactionCount,
    averageDailySpending,
    averageActiveDaySpending,
    activeDaysCount,
    highestSpendingDay,
    lowestSpendingDay,
    mostUsedCategory,
    categoryBreakdown,
    dailyBreakdown,
    dateGroups,
  };
};

export const getYearlyReport = async (userId, year) => {
  const uid = new mongoose.Types.ObjectId(userId);
  const y = Number(year);
  const { start, end } = getYearRange(y);
  const { start: prevStart, end: prevEnd } = getYearRange(y - 1);

  const [currYearMonthly, prevYearMonthly, categoryAgg, colorMap] = await Promise.all([
    Expense.aggregate([
      { $match: { userId: uid, date: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { $month: '$date' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Expense.aggregate([
      { $match: { userId: uid, date: { $gte: prevStart, $lte: prevEnd } } },
      {
        $group: {
          _id: { $month: '$date' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Expense.aggregate([
      { $match: { userId: uid, date: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]),
    getCategoryColorMap(uid),
  ]);

  const currMap = new Map(currYearMonthly.map((m) => [m._id, m]));
  const prevMap = new Map(prevYearMonthly.map((m) => [m._id, m]));

  let totalSpending = 0;
  let transactionCount = 0;
  let prevYearTotalSpending = 0;
  let highestSpendingMonth = null;
  let lowestSpendingMonth = null;

  const monthlyBreakdown = MONTH_SHORT_NAMES.map((label, idx) => {
    const monthNum = idx + 1;
    const curr = currMap.get(monthNum);
    const prev = prevMap.get(monthNum);
    const total = Number((curr?.total || 0).toFixed(2));
    const prevYearTotal = Number((prev?.total || 0).toFixed(2));
    const count = curr?.count || 0;

    totalSpending += total;
    transactionCount += count;
    prevYearTotalSpending += prevYearTotal;

    if (count > 0) {
      if (!highestSpendingMonth || total > highestSpendingMonth.total) {
        highestSpendingMonth = { month: monthNum, label, total, count };
      }
      if (!lowestSpendingMonth || total < lowestSpendingMonth.total) {
        lowestSpendingMonth = { month: monthNum, label, total, count };
      }
    }

    return {
      month: monthNum,
      label,
      total,
      prevYearTotal,
      count,
    };
  });

  totalSpending = Number(totalSpending.toFixed(2));
  prevYearTotalSpending = Number(prevYearTotalSpending.toFixed(2));

  const activeMonths = monthlyBreakdown.filter((m) => m.count > 0).length;
  const averageMonthlySpending =
    activeMonths > 0 ? Number((totalSpending / activeMonths).toFixed(2)) : 0;

  const categoryAnalysis = attachColorsAndPercentages(
    categoryAgg,
    colorMap,
    totalSpending
  );

  return {
    year: y,
    totalSpending,
    prevYearTotalSpending,
    transactionCount,
    averageMonthlySpending,
    activeMonths,
    highestSpendingMonth,
    lowestSpendingMonth,
    monthlyBreakdown,
    categoryAnalysis,
  };
};

export const getCategoryAnalytics = async (userId, { startDate, endDate, month, year }) => {
  const uid = new mongoose.Types.ObjectId(userId);
  const match = { userId: uid };

  if (startDate && endDate) {
    match.date = { $gte: getDayStart(startDate), $lte: getDayEnd(endDate) };
  } else if (month && year) {
    const { start, end } = getMonthRange(Number(year), Number(month));
    match.date = { $gte: start, $lte: end };
  } else if (year) {
    const { start, end } = getYearRange(Number(year));
    match.date = { $gte: start, $lte: end };
  }

  const [agg, colorMap] = await Promise.all([
    Expense.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]),
    getCategoryColorMap(uid),
  ]);

  const totalSpending = Number(agg.reduce((sum, item) => sum + item.total, 0).toFixed(2));

  return {
    totalSpending,
    categories: attachColorsAndPercentages(agg, colorMap, totalSpending),
  };
};
