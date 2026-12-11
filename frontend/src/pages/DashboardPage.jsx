import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  CreditCard,
  Plus,
  Receipt,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import { analyticsService } from '../services/analyticsService';
import { useCurrency } from '../hooks/useCurrency';
import { useRefresh } from '../context/RefreshContext';
import { MONTH_NAMES } from '../utils/constants';
import { formatShortDate } from '../utils/formatDate';
import { StatCard } from '../components/StatCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { CategoryBadge } from '../components/CategoryBadge';
import { PaymentBadge } from '../components/PaymentBadge';
import { ExpenseFormModal } from '../components/ExpenseFormModal';

export const DashboardPage = () => {
  const { format, formatCompact } = useCurrency();
  const { refreshTick, triggerRefresh } = useRefresh();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const fetchDashboard = useCallback(async () => {
    setError('');
    try {
      const res = await analyticsService.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard');
      toast.error(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard, refreshTick]);

  if (loading) {
    return <LoadingSpinner message="Loading your financial overview..." />;
  }

  if (error && !data) {
    return (
      <EmptyState
        title="Unable to load dashboard"
        description={error}
        action={
          <button
            type="button"
            onClick={fetchDashboard}
            className="px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold"
          >
            Retry
          </button>
        }
      />
    );
  }

  const summary = data?.summary || {};
  const charts = data?.charts || {};
  const recent = data?.recentTransactions || [];
  const monthLabel = data?.currentMonth
    ? `${MONTH_NAMES[data.currentMonth - 1]} ${data.currentYear}`
    : 'This Month';

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg px-3.5 py-2.5 text-xs">
        <p className="font-semibold text-navy dark:text-white mb-1">{label}</p>
        {payload.map((entry, idx) => (
          <p key={idx} className="text-slate-600 dark:text-slate-300 tabular-nums">
            <span className="font-semibold text-primary dark:text-indigo-400">
              {format(entry.value)}
            </span>
          </p>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-primary via-indigo-600 to-secondary p-6 text-white shadow-card">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
            {monthLabel} Snapshot
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold mt-1 tabular-nums">
            {format(summary.totalThisMonth || 0)}
          </h2>
          <p className="text-sm text-indigo-100 mt-1">
            {summary.monthTransactionCount || 0} recorded{' '}
            {summary.monthTransactionCount === 1 ? 'expense' : 'expenses'} this month
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/reports/monthly"
            className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-sm font-semibold transition-colors"
          >
            Monthly Report
          </Link>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-primary text-sm font-bold shadow-sm hover:bg-indigo-50 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
        </div>
      </div>

      {/* 5 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard
          title="This Month"
          value={format(summary.totalThisMonth || 0)}
          subtitle={`${summary.monthTransactionCount || 0} transactions`}
          icon={Wallet}
          accent="indigo"
        />
        <StatCard
          title="Today"
          value={format(summary.totalToday || 0)}
          subtitle={`${summary.todayTransactionCount || 0} expenses today`}
          icon={Calendar}
          accent="emerald"
        />
        <StatCard
          title="This Week"
          value={format(summary.totalThisWeek || 0)}
          subtitle={`${summary.weekTransactionCount || 0} expenses this week`}
          icon={CalendarDays}
          accent="violet"
        />
        <StatCard
          title="Total Transactions"
          value={String(summary.totalTransactions || 0)}
          subtitle="All-time recorded items"
          icon={Receipt}
          accent="amber"
        />
        <StatCard
          title="Highest This Month"
          value={
            summary.highestExpenseThisMonth
              ? format(summary.highestExpenseThisMonth.amount)
              : format(0)
          }
          subtitle={
            summary.highestExpenseThisMonth
              ? `${summary.highestExpenseThisMonth.title} • ${summary.highestExpenseThisMonth.category}`
              : 'No expenses this month'
          }
          icon={TrendingUp}
          accent="rose"
        />
      </div>

      {/* 4 Interactive Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Expense Overview */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-navy dark:text-white">
                Monthly Expense Overview
              </h3>
              <p className="text-xs text-muted dark:text-slate-400">
                Spending across {data?.currentYear}
              </p>
            </div>
            <Link
              to="/reports/yearly"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Yearly view
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyOverview || []} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={formatCompact} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="total" name="Monthly Total" fill="#4F46E5" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Weekly Spending Analysis */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-navy dark:text-white">
                Weekly Spending Analysis
              </h3>
              <p className="text-xs text-muted dark:text-slate-400">
                Monday through Sunday of current week
              </p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.weeklyAnalysis || []} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={formatCompact} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="total" name="Daily Total" fill="#8B5CF6" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category-wise Expense Distribution */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-navy dark:text-white">
                Category-wise Distribution
              </h3>
              <p className="text-xs text-muted dark:text-slate-400">
                Share of spending in {monthLabel}
              </p>
            </div>
          </div>
          {charts.categoryDistribution?.length ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.categoryDistribution}
                    dataKey="total"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={84}
                    paddingAngle={3}
                  >
                    {charts.categoryDistribution.map((entry) => (
                      <Cell key={entry.category} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [format(value), name]}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    iconType="circle"
                    wrapperStyle={{ fontSize: '11px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center text-sm text-muted">
              No expenses recorded this month yet.
            </div>
          )}
        </div>

        {/* Daily Spending Trends */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-navy dark:text-white">
                Daily Spending Trends
              </h3>
              <p className="text-xs text-muted dark:text-slate-400">
                Day-by-day trajectory for {monthLabel}
              </p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.dailyTrends || []} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="dailyTrendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={formatCompact} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  fill="url(#dailyTrendGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-navy dark:text-white">
              Recent Transactions
            </h3>
            <p className="text-xs text-muted dark:text-slate-400">
              Your latest recorded expenses
            </p>
          </div>
          <Link
            to="/expenses"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-primary bg-primary-50 dark:bg-primary/15 hover:bg-primary-100 transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={CreditCard}
              title="No expenses recorded yet"
              description="Add your first expense to start seeing real-time spending analytics and charts."
              action={
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  Add Your First Expense
                </button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-muted dark:text-slate-400 bg-slate-50/60 dark:bg-slate-800/40">
                  <th className="py-3 px-6">Expense</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-6 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {recent.map((exp) => (
                  <tr
                    key={exp._id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-6 font-semibold text-navy dark:text-slate-100">
                      {exp.title}
                    </td>
                    <td className="py-3.5 px-4">
                      <CategoryBadge category={exp.category} />
                    </td>
                    <td className="py-3.5 px-4 text-muted dark:text-slate-400 whitespace-nowrap">
                      {formatShortDate(exp.date)}
                    </td>
                    <td className="py-3.5 px-4">
                      <PaymentBadge method={exp.paymentMethod} />
                    </td>
                    <td className="py-3.5 px-6 text-right font-bold text-navy dark:text-white tabular-nums whitespace-nowrap">
                      {format(exp.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ExpenseFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => triggerRefresh()}
      />
    </div>
  );
};
