import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Flame,
  Hash,
  Layers,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import { analyticsService } from '../services/analyticsService';
import { expenseService } from '../services/expenseService';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../hooks/useCurrency';
import { useRefresh } from '../context/RefreshContext';
import { MONTH_NAMES } from '../utils/constants';
import { formatDayMonth, formatLongDate } from '../utils/formatDate';
import { exportExpensesToCSV, exportMonthlyReportPDF } from '../utils/exportUtils';
import { StatCard } from '../components/StatCard';
import { DateGroupList } from '../components/DateGroupList';
import { ExpenseFormModal } from '../components/ExpenseFormModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export const MonthlyReportPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { currency, format, formatCompact } = useCurrency();
  const { refreshTick, triggerRefresh } = useRefresh();

  const now = new Date();
  const initialMonth = Number(searchParams.get('month')) || now.getMonth() + 1;
  const initialYear = Number(searchParams.get('year')) || now.getFullYear();

  const [month, setMonth] = useState(initialMonth);
  const [year, setYear] = useState(initialYear);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const [editingExpense, setEditingExpense] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deletingExpense, setDeletingExpense] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const yearOptions = [];
  for (let y = now.getFullYear() + 1; y >= now.getFullYear() - 10; y -= 1) {
    yearOptions.push(y);
  }

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const data = await analyticsService.getMonthly(month, year);
      setReport(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load monthly report');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    setSearchParams({ month: String(month), year: String(year) }, { replace: true });
    fetchReport();
  }, [month, year, fetchReport, refreshTick, setSearchParams]);

  const goPrevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingExpense) return;
    setDeleting(true);
    try {
      await expenseService.remove(deletingExpense._id);
      toast.success('Expense deleted');
      setDeletingExpense(null);
      triggerRefresh();
    } catch (err) {
      toast.error(err.message || 'Failed to delete expense');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportPDF = async () => {
    if (!report) return;
    try {
      await exportMonthlyReportPDF(report, currency, user?.name || 'User');
      toast.success('Monthly PDF report ready');
    } catch (err) {
      toast.error(err.message || 'Could not export PDF');
    }
  };

  const handleExportCSV = async () => {
    const allExpenses = (report?.dateGroups || []).flatMap((g) => g.expenses || []);
    if (!allExpenses.length) {
      toast.error('No expenses in this month to export');
      return;
    }
    try {
      await exportExpensesToCSV(
        allExpenses,
        `expenses-${year}-${String(month).padStart(2, '0')}.csv`
      );
      toast.success('Monthly CSV ready');
    } catch (err) {
      toast.error(err.message || 'Could not export CSV');
    }
  };

  return (
    <div className="space-y-6">
      {/* Report Type Switcher (useful on mobile Bottom Nav) */}
      <div className="flex items-center gap-2">
        <span className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold">
          Monthly Report
        </span>
        <Link
          to="/reports/yearly"
          className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-navy dark:text-slate-200 hover:bg-slate-50"
        >
          Yearly Report
        </Link>
      </div>
      {/* Month / Year Navigation Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={goPrevMonth}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-navy dark:text-white transition-colors"
            title="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            {MONTH_NAMES.map((name, idx) => (
              <option key={name} value={idx + 1}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={goNextMonth}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-navy dark:text-white transition-colors"
            title="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-navy dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            CSV
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <FileText className="w-4 h-4" />
            Export PDF Report
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message={`Calculating ${MONTH_NAMES[month - 1]} ${year} report...`} />
      ) : (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard
              title={`Total (${MONTH_NAMES[month - 1]} ${year})`}
              value={format(report?.totalSpending || 0)}
              subtitle={`${report?.activeDaysCount || 0} active spending days`}
              icon={Wallet}
              accent="indigo"
            />
            <StatCard
              title="Total Transactions"
              value={String(report?.transactionCount || 0)}
              subtitle={`Across ${report?.categoryBreakdown?.length || 0} categories`}
              icon={Hash}
              accent="violet"
            />
            <StatCard
              title="Average Daily Spending"
              value={format(report?.averageDailySpending || 0)}
              subtitle={`Across ${report?.daysInMonth || 30} days in month`}
              icon={Flame}
              accent="emerald"
            />
            <StatCard
              title="Highest Spending Day"
              value={
                report?.highestSpendingDay
                  ? format(report.highestSpendingDay.total)
                  : format(0)
              }
              subtitle={
                report?.highestSpendingDay
                  ? `${formatLongDate(report.highestSpendingDay.date)} (${report.highestSpendingDay.count} txns)`
                  : 'No expenses recorded'
              }
              icon={TrendingUp}
              accent="rose"
            />
            <StatCard
              title="Lowest Spending Day"
              value={
                report?.lowestSpendingDay
                  ? format(report.lowestSpendingDay.total)
                  : format(0)
              }
              subtitle={
                report?.lowestSpendingDay
                  ? `${formatLongDate(report.lowestSpendingDay.date)} (${report.lowestSpendingDay.count} txns)`
                  : 'No expenses recorded'
              }
              icon={TrendingDown}
              accent="amber"
            />
            <StatCard
              title="Most-Used Category"
              value={report?.mostUsedCategory?.category || 'N/A'}
              subtitle={
                report?.mostUsedCategory
                  ? `${report.mostUsedCategory.count} txns • ${format(report.mostUsedCategory.total)}`
                  : 'No transactions yet'
              }
              icon={Layers}
              accent="indigo"
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
              <h3 className="text-base font-bold text-navy dark:text-white mb-1">
                Daily Spending Chart
              </h3>
              <p className="text-xs text-muted dark:text-slate-400 mb-4">
                Every day of {MONTH_NAMES[month - 1]} {year}
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report?.dailyBreakdown || []} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={formatCompact} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(val) => [format(val), 'Spent']}
                      labelFormatter={(day) => `${day} ${MONTH_NAMES[month - 1]} ${year}`}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                    />
                    <Bar dataKey="total" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
              <h3 className="text-base font-bold text-navy dark:text-white mb-1">
                Category Breakdown
              </h3>
              <p className="text-xs text-muted dark:text-slate-400 mb-4">
                Spending distribution
              </p>
              {report?.categoryBreakdown?.length ? (
                <>
                  <div className="h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={report.categoryBreakdown}
                          dataKey="total"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={68}
                          paddingAngle={2}
                        >
                          {report.categoryBreakdown.map((item) => (
                            <Cell key={item.category} fill={item.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val) => format(val)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2.5 mt-3 max-h-40 overflow-y-auto pr-1">
                    {report.categoryBreakdown.map((cat) => (
                      <div key={cat.category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-navy dark:text-slate-200 flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: cat.color }}
                            />
                            {cat.category}
                          </span>
                          <span className="font-bold text-navy dark:text-white tabular-nums">
                            {format(cat.total)} ({cat.percentage}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="h-56 flex items-center justify-center text-sm text-muted">
                  No category data for this month.
                </div>
              )}
            </div>
          </div>

          {/* Daily Breakdown List */}
          {report?.dailyBreakdown?.some((d) => d.total > 0) && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
              <h3 className="text-base font-bold text-navy dark:text-white mb-3">
                Daily Breakdown ({MONTH_NAMES[month - 1]} {year})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {report.dailyBreakdown
                  .filter((d) => d.total > 0)
                  .map((d) => (
                    <div
                      key={d.date}
                      className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 px-3 py-2.5"
                    >
                      <p className="text-xs font-medium text-muted dark:text-slate-400">
                        {formatDayMonth(d.date)}
                      </p>
                      <p className="text-sm font-bold text-navy dark:text-white mt-0.5 tabular-nums">
                        {format(d.total)}
                      </p>
                      <p className="text-[11px] text-muted dark:text-slate-400">
                        {d.count} {d.count === 1 ? 'item' : 'items'}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Complete Date-wise History for Month */}
          <div className="space-y-3">
            <h3 className="text-lg font-bold text-navy dark:text-white">
              Complete Date-wise History — {MONTH_NAMES[month - 1]} {year}
            </h3>
            {report?.dateGroups?.length ? (
              <DateGroupList
                groups={report.dateGroups}
                onEdit={(exp) => {
                  setEditingExpense(exp);
                  setModalOpen(true);
                }}
                onDelete={(exp) => setDeletingExpense(exp)}
              />
            ) : (
              <EmptyState
                title={`No expenses in ${MONTH_NAMES[month - 1]} ${year}`}
                description="Use the navigation arrows above to browse other months or add a new expense."
              />
            )}
          </div>
        </>
      )}

      <ExpenseFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingExpense(null);
        }}
        initialExpense={editingExpense}
        onSuccess={() => triggerRefresh()}
      />

      <ConfirmDialog
        open={Boolean(deletingExpense)}
        title="Delete Expense"
        message={`Delete "${deletingExpense?.title}" (${format(
          deletingExpense?.amount || 0
        )})?`}
        loading={deleting}
        onCancel={() => setDeletingExpense(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};
