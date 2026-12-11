import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Plus,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { expenseService } from '../services/expenseService';
import { useCurrency } from '../hooks/useCurrency';
import { useRefresh } from '../context/RefreshContext';
import { MONTH_NAMES } from '../utils/constants';
import { formatLongDate, getLocalTodayStr, toDateInputValue } from '../utils/formatDate';
import { CategoryBadge } from '../components/CategoryBadge';
import { PaymentBadge } from '../components/PaymentBadge';
import { ExpenseFormModal } from '../components/ExpenseFormModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LoadingSpinner } from '../components/LoadingSpinner';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarPage = () => {
  const { format, formatCompact } = useCurrency();
  const { refreshTick, triggerRefresh } = useRefresh();

  const todayStr = getLocalTodayStr();
  const [todayY, todayM] = todayStr.split('-').map(Number);

  const [month, setMonth] = useState(todayM);
  const [year, setYear] = useState(todayY);
  const [selectedDate, setSelectedDate] = useState(todayStr);

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deletingExpense, setDeletingExpense] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMonthExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const data = await expenseService.getAll({ month, year, sort: 'newest' });
      setExpenses(data.expenses || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load calendar expenses');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    fetchMonthExpenses();
  }, [fetchMonthExpenses, refreshTick]);

  // Group expenses by YYYY-MM-DD
  const expensesByDate = useMemo(() => {
    const map = new Map();
    expenses.forEach((exp) => {
      const key = toDateInputValue(exp.date);
      if (!map.has(key)) {
        map.set(key, { total: 0, items: [] });
      }
      const entry = map.get(key);
      entry.total += Number(exp.amount) || 0;
      entry.items.push(exp);
    });
    return map;
  }, [expenses]);

  // Build calendar cells
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const cells = [];

    for (let i = 0; i < firstDayOfWeek; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        day,
        dateStr,
        summary: expensesByDate.get(dateStr) || { total: 0, items: [] },
      });
    }
    return cells;
  }, [year, month, expensesByDate]);

  const selectedDayInfo = expensesByDate.get(selectedDate) || { total: 0, items: [] };
  const monthTotal = useMemo(
    () => expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [expenses]
  );

  const goPrevMonth = () => {
    const nextM = month === 1 ? 12 : month - 1;
    const nextY = month === 1 ? year - 1 : year;
    setMonth(nextM);
    setYear(nextY);
    setSelectedDate(`${nextY}-${String(nextM).padStart(2, '0')}-01`);
  };

  const goNextMonth = () => {
    const nextM = month === 12 ? 1 : month + 1;
    const nextY = month === 12 ? year + 1 : year;
    setMonth(nextM);
    setYear(nextY);
    setSelectedDate(`${nextY}-${String(nextM).padStart(2, '0')}-01`);
  };

  const goToday = () => {
    setMonth(todayM);
    setYear(todayY);
    setSelectedDate(todayStr);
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

  const yearOptions = [];
  for (let y = todayY + 2; y >= todayY - 10; y -= 1) {
    yearOptions.push(y);
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card">
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={goPrevMonth}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-navy dark:text-white"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <select
            value={month}
            onChange={(e) => {
              const m = Number(e.target.value);
              setMonth(m);
              setSelectedDate(`${year}-${String(m).padStart(2, '0')}-01`);
            }}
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
            onChange={(e) => {
              const y = Number(e.target.value);
              setYear(y);
              setSelectedDate(`${y}-${String(month).padStart(2, '0')}-01`);
            }}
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

          <button
            type="button"
            onClick={goToday}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-primary bg-primary-50 dark:bg-primary/15 hover:bg-primary-100"
          >
            Today
          </button>
        </div>

        <div className="text-sm">
          <span className="text-muted dark:text-slate-400">Month Total: </span>
          <strong className="text-navy dark:text-white tabular-nums">
            {format(monthTotal)}
          </strong>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <div className="xl:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 sm:p-5 shadow-card overflow-hidden">
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5 mb-2">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-muted dark:text-slate-400 py-1.5"
              >
                {day}
              </div>
            ))}
          </div>

          {loading ? (
            <LoadingSpinner message="Loading calendar..." />
          ) : (
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {calendarCells.map((cell, idx) => {
                if (!cell) {
                  return <div key={`empty-${idx}`} className="h-16 sm:h-24 rounded-xl bg-slate-50/40 dark:bg-slate-800/20" />;
                }

                const hasExpenses = cell.summary.items.length > 0;
                const isSelected = cell.dateStr === selectedDate;
                const isToday = cell.dateStr === todayStr;

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateStr)}
                    className={`h-16 sm:h-24 min-w-0 rounded-xl p-1.5 sm:p-2 text-left flex flex-col justify-between border transition-all ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/25 bg-primary-50/60 dark:bg-primary/20'
                        : hasExpenses
                        ? 'border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/30 dark:bg-indigo-950/20 hover:border-primary/50'
                        : 'border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs sm:text-sm font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                          isToday
                            ? 'bg-primary text-white'
                            : 'text-navy dark:text-slate-200'
                        }`}
                      >
                        {cell.day}
                      </span>
                      {hasExpenses && (
                        <span className="hidden sm:inline-block w-2 h-2 rounded-full bg-primary" />
                      )}
                    </div>

                    {hasExpenses ? (
                      <div className="space-y-0.5 w-full">
                        <p className="text-[11px] sm:text-xs font-bold text-primary dark:text-indigo-300 truncate tabular-nums">
                          {formatCompact(cell.summary.total)}
                        </p>
                        <p className="hidden sm:block text-[10px] text-muted dark:text-slate-400">
                          {cell.summary.items.length}{' '}
                          {cell.summary.items.length === 1 ? 'item' : 'items'}
                        </p>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-300 dark:text-slate-600">—</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Day Details Panel */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card flex flex-col">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted dark:text-slate-400">
                Selected Date
              </p>
              <h3 className="text-lg font-bold text-navy dark:text-white mt-0.5">
                {formatLongDate(selectedDate)}
              </h3>
              <p className="text-xs text-muted dark:text-slate-400 mt-1">
                Total spent:{' '}
                <strong className="text-primary dark:text-indigo-400 tabular-nums">
                  {format(selectedDayInfo.total)}
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary hover:bg-primary-700 text-white text-xs font-semibold shadow-sm shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Here
            </button>
          </div>

          <div className="flex-1 mt-4 space-y-3 overflow-y-auto max-h-[460px]">
            {selectedDayInfo.items.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-muted mx-auto flex items-center justify-center">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-navy dark:text-slate-200">
                  No expenses on this date
                </p>
                <p className="text-xs text-muted dark:text-slate-400">
                  Click &ldquo;Add Here&rdquo; to record an expense for{' '}
                  {formatLongDate(selectedDate)}.
                </p>
              </div>
            ) : (
              selectedDayInfo.items.map((exp) => (
                <div
                  key={exp._id}
                  className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-navy dark:text-white truncate">
                        {exp.title}
                      </p>
                      {exp.description && (
                        <p className="text-xs text-muted dark:text-slate-400 mt-0.5 line-clamp-2">
                          {exp.description}
                        </p>
                      )}
                    </div>
                    <span className="font-bold text-sm text-navy dark:text-white tabular-nums shrink-0">
                      {format(exp.amount)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <CategoryBadge category={exp.category} />
                      <PaymentBadge method={exp.paymentMethod} />
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingExpense(exp);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-primary"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingExpense(exp)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-danger"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <ExpenseFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingExpense(null);
        }}
        initialExpense={editingExpense}
        defaultDate={selectedDate}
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
