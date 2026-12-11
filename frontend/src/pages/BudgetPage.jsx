import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { budgetService } from '../services/budgetService';
import { useCategories } from '../context/CategoryContext';
import { useCurrency } from '../hooks/useCurrency';
import { useRefresh } from '../context/RefreshContext';
import { MONTH_NAMES } from '../utils/constants';
import { CategoryBadge } from '../components/CategoryBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export const BudgetPage = () => {
  const { categories } = useCategories();
  const { symbol, format } = useCurrency();
  const { refreshTick } = useRefresh();

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [budget, setBudget] = useState(null);
  const [monthSpending, setMonthSpending] = useState(null);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [totalBudgetInput, setTotalBudgetInput] = useState('');
  const [categoryRows, setCategoryRows] = useState([]);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchBudget = useCallback(async () => {
    setLoading(true);
    try {
      const data = await budgetService.get({ month, year });
      setBudget(data.budget || null);
      setMonthSpending(data.monthSpending || null);

      if (data.budget) {
        setTotalBudgetInput(String(data.budget.totalBudget));
        setCategoryRows(
          (data.budget.categoryBudgets || []).map((cb) => ({
            category: cb.category,
            limit: String(cb.limit),
          }))
        );
      } else {
        setTotalBudgetInput('');
        setCategoryRows([]);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load budget');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    fetchBudget();
  }, [fetchBudget, refreshTick]);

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

  const handleAddCategoryRow = () => {
    const used = new Set(categoryRows.map((r) => r.category));
    const available = categories.find((c) => !used.has(c.name));
    if (!available) {
      toast.error('All categories already have a budget row');
      return;
    }
    setCategoryRows((prev) => [...prev, { category: available.name, limit: '' }]);
  };

  const handleRemoveCategoryRow = (idx) => {
    setCategoryRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    const totalNum = Number(totalBudgetInput);
    if (totalBudgetInput === '' || Number.isNaN(totalNum) || totalNum < 0) {
      toast.error('Please enter a valid monthly budget amount');
      return;
    }

    const parsedCats = [];
    const seen = new Set();
    for (const row of categoryRows) {
      if (!row.category || row.limit === '') continue;
      if (seen.has(row.category)) {
        toast.error(`Duplicate category budget: ${row.category}`);
        return;
      }
      const lim = Number(row.limit);
      if (Number.isNaN(lim) || lim < 0) {
        toast.error(`Invalid limit for ${row.category}`);
        return;
      }
      seen.add(row.category);
      parsedCats.push({ category: row.category, limit: lim });
    }

    setSaving(true);
    try {
      const res = await budgetService.save({
        month,
        year,
        totalBudget: totalNum,
        categoryBudgets: parsedCats,
      });
      setBudget(res.budget);
      setEditing(false);
      toast.success(`Budget saved for ${MONTH_NAMES[month - 1]} ${year}`);
    } catch (err) {
      toast.error(err.message || 'Failed to save budget');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBudget = async () => {
    if (!budget?._id) return;
    setDeleting(true);
    try {
      await budgetService.remove(budget._id);
      toast.success('Budget deleted');
      setConfirmDelete(false);
      setEditing(false);
      fetchBudget();
    } catch (err) {
      toast.error(err.message || 'Failed to delete budget');
    } finally {
      setDeleting(false);
    }
  };

  const getStatusStyles = (status) => {
    if (status === 'exceeded') {
      return {
        bar: 'bg-danger',
        badge: 'bg-red-50 text-danger dark:bg-red-950/50',
        label: 'Budget Exceeded',
        Icon: AlertTriangle,
      };
    }
    if (status === 'warning') {
      return {
        bar: 'bg-amber-500',
        badge: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
        label: 'Approaching Limit',
        Icon: AlertTriangle,
      };
    }
    return {
      bar: 'bg-emerald-500',
      badge: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
      label: 'On Track',
      Icon: CheckCircle2,
    };
  };

  const yearOptions = [];
  for (let y = now.getFullYear() + 1; y >= now.getFullYear() - 5; y -= 1) {
    yearOptions.push(y);
  }

  return (
    <div className="space-y-6">
      {/* Month Selector Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={goPrevMonth}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-navy dark:text-white"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-navy dark:text-white"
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
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-navy dark:text-white"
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
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-navy dark:text-white"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          {budget && !editing && (
            <>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-navy dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Edit3 className="w-4 h-4 text-primary" />
                Edit Budget
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-danger bg-red-50 dark:bg-red-950/40 hover:bg-red-100"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </>
          )}
          {!budget && !editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white text-sm font-semibold shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Set Monthly Budget
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading budget overview..." />
      ) : editing ? (
        <form
          onSubmit={handleSaveBudget}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-card space-y-6"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-lg font-bold text-navy dark:text-white">
                {budget ? 'Update' : 'Create'} Budget — {MONTH_NAMES[month - 1]} {year}
              </h3>
              <p className="text-xs text-muted dark:text-slate-400">
                Define your overall monthly limit and optional per-category spending caps
              </p>
            </div>
          </div>

          <div className="max-w-sm">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Overall Monthly Budget ({symbol}) *
            </label>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={totalBudgetInput}
              onChange={(e) => setTotalBudgetInput(e.target.value)}
              placeholder="e.g. 30000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm font-semibold text-navy dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Category-wise Spending Limits
              </label>
              <button
                type="button"
                onClick={handleAddCategoryRow}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Category Limit
              </button>
            </div>

            {categoryRows.length === 0 ? (
              <p className="text-xs text-muted dark:text-slate-400 py-2">
                No category-specific budgets added yet. Click &ldquo;Add Category Limit&rdquo; to set limits per category.
              </p>
            ) : (
              <div className="space-y-2.5">
                {categoryRows.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <select
                      value={row.category}
                      onChange={(e) =>
                        setCategoryRows((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, category: e.target.value } : r
                          )
                        )
                      }
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white"
                    >
                      {categories.map((c) => (
                        <option key={c._id || c.name} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={row.limit}
                      onChange={(e) =>
                        setCategoryRows((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, limit: e.target.value } : r
                          )
                        )
                      }
                      placeholder={`Limit (${symbol})`}
                      className="w-36 sm:w-44 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm font-semibold text-navy dark:text-white tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveCategoryRow(idx)}
                      className="p-2 rounded-lg text-slate-400 hover:text-danger hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-primary to-secondary hover:opacity-95 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
        </form>
      ) : !budget ? (
        <EmptyState
          icon={Target}
          title={`No budget set for ${MONTH_NAMES[month - 1]} ${year}`}
          description={`You have spent ${format(
            monthSpending?.totalSpent || 0
          )} so far this month. Set a monthly budget to monitor your limits and get overspending alerts.`}
          action={
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Set Budget for {MONTH_NAMES[month - 1]}
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Overall Monthly Budget Card */}
          {(() => {
            const st = getStatusStyles(budget.status);
            const StatusIcon = st.Icon;
            const cappedWidth = Math.min(100, Math.max(0, budget.percentage));
            return (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-card space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted dark:text-slate-400">
                      {MONTH_NAMES[month - 1]} {year} Monthly Budget
                    </p>
                    <h2 className="text-2xl font-extrabold text-navy dark:text-white mt-1 tabular-nums">
                      {format(budget.totalBudget)}
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold self-start sm:self-center ${st.badge}`}
                  >
                    <StatusIcon className="w-3.5 h-3.5" />
                    {st.label} ({budget.percentage}%)
                  </span>
                </div>

                {budget.status === 'exceeded' && (
                  <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-semibold text-danger">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      Warning: You have exceeded your monthly budget by{' '}
                      {format(Math.abs(budget.remaining))}!
                    </span>
                  </div>
                )}

                {budget.status === 'warning' && (
                  <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      Heads up: You have used {budget.percentage}% of your monthly budget.{' '}
                      {format(budget.remaining)} remaining.
                    </span>
                  </div>
                )}

                <div>
                  <div className="h-3.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${st.bar}`}
                      style={{ width: `${cappedWidth}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4">
                    <p className="text-xs text-muted dark:text-slate-400">Monthly Budget</p>
                    <p className="text-lg font-bold text-navy dark:text-white mt-0.5 tabular-nums">
                      {format(budget.totalBudget)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4">
                    <p className="text-xs text-muted dark:text-slate-400">Total Spent</p>
                    <p className="text-lg font-bold text-primary dark:text-indigo-400 mt-0.5 tabular-nums">
                      {format(budget.totalSpent)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4">
                    <p className="text-xs text-muted dark:text-slate-400">
                      {budget.remaining >= 0 ? 'Remaining' : 'Over Budget By'}
                    </p>
                    <p
                      className={`text-lg font-bold mt-0.5 tabular-nums ${
                        budget.remaining >= 0 ? 'text-emerald-600' : 'text-danger'
                      }`}
                    >
                      {format(Math.abs(budget.remaining))}
                    </p>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Category-wise Budgets */}
          <div className="space-y-3">
            <h3 className="text-lg font-bold text-navy dark:text-white">
              Category-wise Budgets
            </h3>
            {budget.categoryProgress?.length ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {budget.categoryProgress.map((cp) => {
                  const st = getStatusStyles(cp.status);
                  const capped = Math.min(100, Math.max(0, cp.percentage));
                  return (
                    <div
                      key={cp.category}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <CategoryBadge category={cp.category} size="md" />
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${st.badge}`}>
                          {cp.percentage}%
                        </span>
                      </div>

                      <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${st.bar}`}
                          style={{ width: `${capped}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted dark:text-slate-400 tabular-nums">
                          Spent: <strong className="text-navy dark:text-white">{format(cp.spent)}</strong> / {format(cp.limit)}
                        </span>
                        <span
                          className={`font-semibold tabular-nums ${
                            cp.remaining >= 0 ? 'text-emerald-600' : 'text-danger'
                          }`}
                        >
                          {cp.remaining >= 0
                            ? `${format(cp.remaining)} left`
                            : `Exceeded by ${format(Math.abs(cp.remaining))}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 text-sm text-muted dark:text-slate-400">
                No category-specific limits configured for this month. Click &ldquo;Edit Budget&rdquo; above to add category limits.
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete Monthly Budget"
        message={`Are you sure you want to remove the budget for ${MONTH_NAMES[month - 1]} ${year}? Your expense records will remain untouched.`}
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={handleDeleteBudget}
      />
    </div>
  );
};
