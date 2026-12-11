import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  Edit2,
  Filter,
  LayoutList,
  Plus,
  RotateCcw,
  Search,
  Table2,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { expenseService } from '../services/expenseService';
import { useCategories } from '../context/CategoryContext';
import { useCurrency } from '../hooks/useCurrency';
import { useDebounce } from '../hooks/useDebounce';
import { useRefresh } from '../context/RefreshContext';
import { PAYMENT_METHODS } from '../utils/constants';
import { formatShortDate, groupExpensesByDate } from '../utils/formatDate';
import { exportExpensesToCSV } from '../utils/exportUtils';
import { DateGroupList } from '../components/DateGroupList';
import { ExpenseFormModal } from '../components/ExpenseFormModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CategoryBadge } from '../components/CategoryBadge';
import { PaymentBadge } from '../components/PaymentBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export const ExpensesPage = () => {
  const { categories } = useCategories();
  const { format } = useCurrency();
  const { refreshTick, triggerRefresh } = useRefresh();

  const [expenses, setExpenses] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [category, setCategory] = useState('all');
  const [paymentMethod, setPaymentMethod] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sort, setSort] = useState('newest');
  const [viewMode, setViewMode] = useState('datewise'); // 'datewise' | 'table'

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deletingExpense, setDeletingExpense] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const data = await expenseService.getAll({
        search: debouncedSearch,
        category,
        paymentMethod,
        startDate,
        endDate,
        sort,
      });
      setExpenses(data.expenses || []);
      setTotalAmount(data.totalAmount || 0);
    } catch (err) {
      toast.error(err.message || 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category, paymentMethod, startDate, endDate, sort]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses, refreshTick]);

  const dateGroups = useMemo(() => groupExpensesByDate(expenses), [expenses]);

  const handleResetFilters = () => {
    setSearch('');
    setCategory('all');
    setPaymentMethod('all');
    setStartDate('');
    setEndDate('');
    setSort('newest');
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

  const handleExportCSV = async () => {
    if (!expenses.length) {
      toast.error('No expenses to export');
      return;
    }
    try {
      const suffix = startDate || endDate ? `${startDate || 'start'}_to_${endDate || 'end'}` : 'all';
      await exportExpensesToCSV(expenses, `expenses-${suffix}.csv`);
      toast.success('CSV exported');
    } catch (err) {
      toast.error(err.message || 'Could not export CSV');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-navy dark:text-white">
            All Recorded Expenses
          </h2>
          <p className="text-sm text-muted dark:text-slate-400">
            Search, filter, group by date, or export your complete spending history
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-navy dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-4 h-4 text-primary" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingExpense(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-primary to-secondary text-white text-sm font-semibold shadow-sm hover:opacity-95"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-navy dark:text-white">
            <Filter className="w-4 h-4 text-primary" />
            <span>Search &amp; Filters</span>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-primary transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or notes..."
              className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id || cat.name} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="all">All Payments</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            title="From date"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            title="To date"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-4 text-sm">
            <span className="text-muted dark:text-slate-400">
              Showing <strong className="text-navy dark:text-white">{expenses.length}</strong>{' '}
              {expenses.length === 1 ? 'expense' : 'expenses'}
            </span>
            <span className="text-muted dark:text-slate-400">
              Total:{' '}
              <strong className="text-primary dark:text-indigo-400 tabular-nums">
                {format(totalAmount)}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-navy dark:text-white focus:outline-none"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="highest">Sort: Highest Amount</option>
              <option value="lowest">Sort: Lowest Amount</option>
            </select>

            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('datewise')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  viewMode === 'datewise'
                    ? 'bg-white dark:bg-slate-900 text-primary shadow-sm'
                    : 'text-muted hover:text-navy dark:hover:text-white'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" />
                Date-wise
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-900 text-primary shadow-sm'
                    : 'text-muted hover:text-navy dark:hover:text-white'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                Table
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <LoadingSpinner message="Fetching your expenses..." />
      ) : expenses.length === 0 ? (
        <EmptyState
          title="No matching expenses"
          description="Try adjusting your search or date filters, or add a new expense."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingExpense(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Add Expense
            </button>
          }
        />
      ) : viewMode === 'datewise' ? (
        <DateGroupList
          groups={dateGroups}
          onEdit={(exp) => {
            setEditingExpense(exp);
            setModalOpen(true);
          }}
          onDelete={(exp) => setDeletingExpense(exp)}
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-card overflow-hidden">
          {/* Mobile-friendly transaction cards */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {expenses.map((exp) => (
              <div key={exp._id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-navy dark:text-white truncate">
                      {exp.title}
                    </p>
                    <p className="text-xs text-muted dark:text-slate-400">
                      {formatShortDate(exp.date)}
                    </p>
                  </div>
                  <span className="text-base font-bold text-navy dark:text-white tabular-nums shrink-0">
                    {format(exp.amount)}
                  </span>
                </div>
                {exp.description && (
                  <p className="text-xs text-muted dark:text-slate-400 line-clamp-2">
                    {exp.description}
                  </p>
                )}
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
                      className="p-2 rounded-lg text-slate-500 hover:text-primary"
                      title="Edit"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingExpense(exp)}
                      className="p-2 rounded-lg text-slate-500 hover:text-danger"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-muted dark:text-slate-400 bg-slate-50/70 dark:bg-slate-800/40">
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-4">Title</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {expenses.map((exp) => (
                  <tr key={exp._id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-5 text-muted dark:text-slate-400 whitespace-nowrap">
                      {formatShortDate(exp.date)}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-navy dark:text-white">{exp.title}</p>
                      {exp.description && (
                        <p className="text-xs text-muted dark:text-slate-400 line-clamp-1">
                          {exp.description}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <CategoryBadge category={exp.category} />
                    </td>
                    <td className="py-3.5 px-4">
                      <PaymentBadge method={exp.paymentMethod} />
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-navy dark:text-white tabular-nums whitespace-nowrap">
                      {format(exp.amount)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingExpense(exp);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-primary hover:bg-primary-50 dark:hover:bg-primary/15"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingExpense(exp)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-danger hover:bg-red-50 dark:hover:bg-red-950/40 ml-1"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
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
        message={`Are you sure you want to delete "${deletingExpense?.title}" (${format(
          deletingExpense?.amount || 0
        )})? All reports will be updated automatically.`}
        loading={deleting}
        onCancel={() => setDeletingExpense(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};
