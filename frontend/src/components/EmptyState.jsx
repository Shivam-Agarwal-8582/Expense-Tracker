import { Inbox } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'Get started by adding your first entry.',
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40">
      <div className="w-12 h-12 rounded-2xl bg-primary-50 dark:bg-primary/15 text-primary flex items-center justify-center mb-4">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-navy dark:text-slate-100 mb-1">
        {title}
      </h3>
      <p className="text-sm text-muted dark:text-slate-400 max-w-sm mb-5">
        {description}
      </p>
      {action}
    </div>
  );
};
