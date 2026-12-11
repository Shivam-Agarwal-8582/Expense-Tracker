import { CalendarDays, Edit2, Trash2 } from 'lucide-react';
import { useCurrency } from '../hooks/useCurrency';
import { formatLongDate } from '../utils/formatDate';
import { CategoryBadge } from './CategoryBadge';
import { PaymentBadge } from './PaymentBadge';

export const DateGroupList = ({ groups = [], onEdit, onDelete }) => {
  const { format } = useCurrency();

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div
          key={group.date}
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-card overflow-hidden"
        >
          <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <CalendarDays className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-navy dark:text-white">
                  {formatLongDate(group.date)}
                </h3>
                <p className="text-xs text-muted dark:text-slate-400">
                  {group.expenses.length}{' '}
                  {group.expenses.length === 1 ? 'transaction' : 'transactions'}
                </p>
              </div>
            </div>
            <span className="text-sm font-bold text-navy dark:text-white tabular-nums">
              {format(group.total)}
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {group.expenses.map((expense) => (
              <div
                key={expense._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-semibold text-sm text-navy dark:text-slate-100">
                      {expense.title}
                    </span>
                    <CategoryBadge category={expense.category} />
                    <PaymentBadge method={expense.paymentMethod} />
                  </div>
                  {expense.description && (
                    <p className="text-xs text-muted dark:text-slate-400 mt-1 line-clamp-2">
                      {expense.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <span className="text-base font-bold text-navy dark:text-white tabular-nums">
                    {format(expense.amount)}
                  </span>
                  {(onEdit || onDelete) && (
                    <div className="flex items-center gap-1">
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(expense)}
                          className="p-2 rounded-lg text-slate-500 hover:text-primary hover:bg-primary-50 dark:hover:bg-primary/15 transition-colors"
                          title="Edit expense"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(expense)}
                          className="p-2 rounded-lg text-slate-500 hover:text-danger hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                          title="Delete expense"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between px-5 py-3 bg-indigo-50/50 dark:bg-indigo-950/20 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted dark:text-slate-400">
              Total for the day
            </span>
            <span className="text-sm font-bold text-primary dark:text-indigo-400 tabular-nums">
              {format(group.total)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
};
