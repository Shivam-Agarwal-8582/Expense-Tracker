import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Hash,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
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
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../hooks/useCurrency';
import { useRefresh } from '../context/RefreshContext';
import { MONTH_NAMES } from '../utils/constants';
import { exportYearlyReportPDF } from '../utils/exportUtils';
import { StatCard } from '../components/StatCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export const YearlyReportPage = () => {
  const { user } = useAuth();
  const { currency, format, formatCompact } = useCurrency();
  const { refreshTick } = useRefresh();

  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const yearOptions = [];
  for (let y = currentYear + 1; y >= currentYear - 10; y -= 1) {
    yearOptions.push(y);
  }

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const data = await analyticsService.getYearly(year);
      setReport(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load yearly report');
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport, refreshTick]);

  const handleExportPDF = async () => {
    if (!report) return;
    try {
      await exportYearlyReportPDF(report, currency, user?.name || 'User');
      toast.success(`Yearly PDF report (${year}) ready`);
    } catch (err) {
      toast.error(err.message || 'Could not export PDF');
    }
  };

  return (
    <div className="space-y-6">
      {/* Report Type Switcher */}
      <div className="flex items-center gap-2">
        <Link
          to="/reports/monthly"
          className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-navy dark:text-slate-200 hover:bg-slate-50"
        >
          Monthly Report
        </Link>
        <span className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold">
          Yearly Report
        </span>
      </div>
      {/* Year Selector Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setYear((y) => y - 1)}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-navy dark:text-white"
            title="Previous year"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setYear((y) => y + 1)}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-navy dark:text-white"
            title="Next year"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleExportPDF}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-700 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <FileText className="w-4 h-4" />
          Export Yearly PDF
        </button>
      </div>

      {loading ? (
        <LoadingSpinner message={`Loading ${year} annual analytics...`} />
      ) : (
        <>
          {/* Annual Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title={`Total Yearly (${year})`}
              value={format(report?.totalSpending || 0)}
              subtitle={`Prev year (${year - 1}): ${format(report?.prevYearTotalSpending || 0)}`}
              icon={Wallet}
              accent="indigo"
            />
            <StatCard
              title="Total Transactions"
              value={String(report?.transactionCount || 0)}
              subtitle={`Avg/active month: ${format(report?.averageMonthlySpending || 0)}`}
              icon={Hash}
              accent="violet"
            />
            <StatCard
              title="Highest Spending Month"
              value={
                report?.highestSpendingMonth
                  ? MONTH_NAMES[report.highestSpendingMonth.month - 1]
                  : 'N/A'
              }
              subtitle={
                report?.highestSpendingMonth
                  ? `${format(report.highestSpendingMonth.total)} (${report.highestSpendingMonth.count} txns)`
                  : 'No records'
              }
              icon={TrendingUp}
              accent="rose"
            />
            <StatCard
              title="Lowest Spending Month"
              value={
                report?.lowestSpendingMonth
                  ? MONTH_NAMES[report.lowestSpendingMonth.month - 1]
                  : 'N/A'
              }
              subtitle={
                report?.lowestSpendingMonth
                  ? `${format(report.lowestSpendingMonth.total)} (${report.lowestSpendingMonth.count} txns)`
                  : 'No records'
              }
              icon={TrendingDown}
              accent="emerald"
            />
          </div>

          {/* Monthly Comparison Chart & Category Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
              <h3 className="text-base font-bold text-navy dark:text-white mb-1">
                Monthly Comparison Chart ({year} vs {year - 1})
              </h3>
              <p className="text-xs text-muted dark:text-slate-400 mb-4">
                Compare month-by-month expenditure against the previous year
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={report?.monthlyBreakdown || []}
                    margin={{ top: 8, right: 8, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={formatCompact} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(val, name) => [format(val), name]}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="total" name={String(year)} fill="#4F46E5" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="prevYearTotal" name={String(year - 1)} fill="#CBD5E1" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
              <h3 className="text-base font-bold text-navy dark:text-white mb-1">
                Category-wise Annual Analysis
              </h3>
              <p className="text-xs text-muted dark:text-slate-400 mb-4">
                Top categories in {year}
              </p>
              {report?.categoryAnalysis?.length ? (
                <>
                  <div className="h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={report.categoryAnalysis}
                          dataKey="total"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={68}
                          paddingAngle={2}
                        >
                          {report.categoryAnalysis.map((c) => (
                            <Cell key={c.category} fill={c.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val) => format(val)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2.5 mt-3 max-h-44 overflow-y-auto pr-1">
                    {report.categoryAnalysis.map((cat) => (
                      <div key={cat.category} className="flex items-center justify-between text-xs">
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
                    ))}
                  </div>
                </>
              ) : (
                <div className="h-56 flex items-center justify-center text-sm text-muted">
                  No expenses recorded for {year}.
                </div>
              )}
            </div>
          </div>

          {/* Month-wise Breakdown Table */}
          {report?.transactionCount === 0 ? (
            <EmptyState
              title={`No spending recorded in ${year}`}
              description="Select another year above or add expenses to view your annual breakdown."
            />
          ) : (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-card overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-base font-bold text-navy dark:text-white">
                  Month-wise Spending Breakdown ({year})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-muted dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                      <th className="py-3 px-6">Month</th>
                      <th className="py-3 px-4">Transactions</th>
                      <th className="py-3 px-4 text-right">{year} Spent</th>
                      <th className="py-3 px-4 text-right">{year - 1} Spent</th>
                      <th className="py-3 px-6 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {(report?.monthlyBreakdown || []).map((m) => (
                      <tr
                        key={m.month}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-3 px-6 font-semibold text-navy dark:text-white">
                          {MONTH_NAMES[m.month - 1]}
                        </td>
                        <td className="py-3 px-4 text-muted dark:text-slate-400">
                          {m.count}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-navy dark:text-white tabular-nums">
                          {format(m.total)}
                        </td>
                        <td className="py-3 px-4 text-right text-muted dark:text-slate-400 tabular-nums">
                          {format(m.prevYearTotal)}
                        </td>
                        <td className="py-3 px-6 text-right">
                          <Link
                            to={`/reports/monthly?month=${m.month}&year=${year}`}
                            className="text-xs font-semibold text-primary hover:underline"
                          >
                            View Report →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
