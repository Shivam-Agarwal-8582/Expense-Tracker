import { useEffect, useState } from 'react';
import { Calendar, Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCategories } from '../context/CategoryContext';
import { useNetwork } from '../context/NetworkContext';
import { useCurrency } from '../hooks/useCurrency';
import { expenseService } from '../services/expenseService';
import { CATEGORY_COLOR_OPTIONS, PAYMENT_METHODS } from '../utils/constants';
import { getLocalTodayStr, toDateInputValue } from '../utils/formatDate';
import { hapticImpact, hapticNotification } from '../utils/nativeBridge';

export const ExpenseFormModal = ({
  open,
  onClose,
  onSuccess,
  initialExpense = null,
  defaultDate = null,
}) => {
  const { categories, addCategory } = useCategories();
  const { isOnline, unsavedDraft, saveFormDraft, clearFormDraft, queueOfflineExpense } =
    useNetwork();
  const { symbol } = useCurrency();
  const isEditing = Boolean(initialExpense?._id);

  const [form, setForm] = useState({
    title: '',
    amount: '',
    category: 'Food & Dining',
    date: getLocalTodayStr(),
    paymentMethod: 'UPI',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(CATEGORY_COLOR_OPTIONS[0]);
  const [creatingCat, setCreatingCat] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setShowNewCat(false);
    setNewCatName('');

    if (initialExpense) {
      setForm({
        title: initialExpense.title || '',
        amount: String(initialExpense.amount ?? ''),
        category: initialExpense.category || categories[0]?.name || 'Food & Dining',
        date: toDateInputValue(initialExpense.date),
        paymentMethod: initialExpense.paymentMethod || 'UPI',
        description: initialExpense.description || '',
      });
    } else if (unsavedDraft && !defaultDate) {
      setForm({
        title: unsavedDraft.title || '',
        amount: unsavedDraft.amount || '',
        category: unsavedDraft.category || categories[0]?.name || 'Food & Dining',
        date: unsavedDraft.date || getLocalTodayStr(),
        paymentMethod: unsavedDraft.paymentMethod || 'UPI',
        description: unsavedDraft.description || '',
      });
    } else {
      setForm({
        title: '',
        amount: '',
        category: categories[0]?.name || 'Food & Dining',
        date: defaultDate ? toDateInputValue(defaultDate) : getLocalTodayStr(),
        paymentMethod: 'UPI',
        description: '',
      });
    }
  }, [open, initialExpense, defaultDate, categories, unsavedDraft]);

  if (!open) return null;

  const updateField = (field, value) => {
    const next = { ...form, [field]: value };
    setForm(next);
    if (!isEditing) {
      saveFormDraft(next);
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Expense title is required';
    const num = Number(form.amount);
    if (!form.amount || Number.isNaN(num) || num <= 0) {
      nextErrors.amount = 'Enter a valid amount greater than 0';
    }
    if (!form.category.trim()) nextErrors.category = 'Category is required';
    if (!form.date) nextErrors.date = 'Date is required';
    if (!form.paymentMethod) nextErrors.paymentMethod = 'Payment method is required';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      title: form.title.trim(),
      amount: Number(form.amount),
      category: form.category,
      date: form.date,
      paymentMethod: form.paymentMethod,
      description: form.description.trim(),
    };

    // If offline while adding new expense, queue cleanly without falsely claiming saved in DB
    if (!isOnline && !isEditing) {
      await queueOfflineExpense(payload);
      await clearFormDraft();
      hapticNotification('warning');
      toast('Offline: queued for sync when connection returns', { icon: '📶' });
      onClose();
      return;
    }

    setSubmitting(true);
    try {
      let saved;
      if (isEditing) {
        const res = await expenseService.update(initialExpense._id, payload);
        saved = res.expense;
        toast.success('Expense updated');
      } else {
        const res = await expenseService.create(payload);
        saved = res.expense;
        await clearFormDraft();
        toast.success('Expense added');
      }

      hapticNotification('success');
      onSuccess?.(saved);
      onClose();
    } catch (err) {
      if (err.isNetworkError && !isEditing) {
        await queueOfflineExpense(payload);
        await clearFormDraft();
        hapticNotification('warning');
        toast('Connection dropped: queued expense for sync once online', { icon: '📶' });
        onClose();
        return;
      }
      hapticNotification('error');
      toast.error(err.message || 'Failed to save expense');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCategory = async () => {
    if (!newCatName.trim()) {
      toast.error('Enter a category name');
      return;
    }
    setCreatingCat(true);
    try {
      const created = await addCategory({
        name: newCatName.trim(),
        color: newCatColor,
        icon: 'Tag',
      });
      updateField('category', created.name);
      setNewCatName('');
      setShowNewCat(false);
      hapticImpact('light');
      toast.success(`Category "${created.name}" created`);
    } catch (err) {
      toast.error(err.message || 'Could not create category');
    } finally {
      setCreatingCat(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden pb-safe">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-primary/5 to-secondary/5">
          <div>
            <h2 className="text-lg font-bold text-navy dark:text-white">
              {isEditing ? 'Edit Expense' : 'Add New Expense'}
            </h2>
            <p className="text-xs text-muted dark:text-slate-400">
              {isEditing
                ? 'Update transaction details and recalculate reports'
                : 'Record spending for today or any past/future date'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Expense Title *
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              placeholder="e.g., Morning Coffee, Groceries, Petrol"
              className="w-full px-3.5 py-3 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
            />
            {errors.title && <p className="text-xs text-danger mt-1">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                Amount ({symbol}) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                  {symbol}
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0.01"
                  value={form.amount}
                  onChange={(e) => updateField('amount', e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-9 pr-3.5 py-3 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm font-semibold text-navy dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
              </div>
              {errors.amount && <p className="text-xs text-danger mt-1">{errors.amount}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                Date *
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => updateField('date', e.target.value)}
                  className="w-full pl-10 pr-3.5 py-3 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                />
              </div>
              {errors.date && <p className="text-xs text-danger mt-1">{errors.date}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Category *
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewCat((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Category
                </button>
              </div>
              <select
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="w-full px-3.5 py-3 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              >
                {categories.map((cat) => (
                  <option key={cat._id || cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.category && <p className="text-xs text-danger mt-1">{errors.category}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
                Payment Method *
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) => updateField('paymentMethod', e.target.value)}
                className="w-full px-3.5 py-3 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
              {errors.paymentMethod && (
                <p className="text-xs text-danger mt-1">{errors.paymentMethod}</p>
              )}
            </div>
          </div>

          {showNewCat && (
            <div className="p-3.5 rounded-xl bg-primary-50/60 dark:bg-slate-800/80 border border-primary/20 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-primary dark:text-indigo-300">
                  Create Custom Category
                </span>
                <button
                  type="button"
                  onClick={() => setShowNewCat(false)}
                  className="text-xs text-muted hover:text-navy dark:hover:text-white"
                >
                  Cancel
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category name (e.g. Subscriptions)"
                  className="flex-1 px-3 py-2 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                <button
                  type="button"
                  onClick={handleCreateCategory}
                  disabled={creatingCat}
                  className="px-4 py-2 min-h-[44px] rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-700 disabled:opacity-60"
                >
                  {creatingCat ? 'Adding...' : 'Add'}
                </button>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {CATEGORY_COLOR_OPTIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewCatColor(c)}
                    className={`w-6 h-6 rounded-full transition-transform ${
                      newCatColor === c ? 'ring-2 ring-offset-2 ring-primary scale-110' : ''
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Select color ${c}`}
                  />
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5">
              Description / Notes
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Optional details about this expense..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 text-sm text-navy dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                if (!isEditing) clearFormDraft();
                onClose();
              }}
              className="px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-primary to-secondary hover:opacity-95 shadow-sm disabled:opacity-60 transition-all"
            >
              {submitting
                ? isEditing
                  ? 'Updating...'
                  : 'Saving...'
                : !isOnline && !isEditing
                ? 'Queue Offline'
                : isEditing
                ? 'Update Expense'
                : 'Save Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
