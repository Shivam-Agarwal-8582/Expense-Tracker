export const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'indigo',
}) => {
  const accents = {
    indigo: 'from-indigo-500/10 to-violet-500/10 text-primary dark:from-indigo-500/20 dark:to-violet-500/20 dark:text-indigo-400',
    violet: 'from-violet-500/10 to-purple-500/10 text-secondary dark:from-violet-500/20 dark:to-purple-500/20 dark:text-violet-400',
    emerald: 'from-emerald-500/10 to-teal-500/10 text-emerald-600 dark:from-emerald-500/20 dark:to-teal-500/20 dark:text-emerald-400',
    amber: 'from-amber-500/10 to-orange-500/10 text-amber-600 dark:from-amber-500/20 dark:to-orange-500/20 dark:text-amber-400',
    rose: 'from-rose-500/10 to-red-500/10 text-rose-600 dark:from-rose-500/20 dark:to-red-500/20 dark:text-rose-400',
  };

  return (
    <div className="group relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold text-navy dark:text-white tabular-nums truncate">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs text-muted dark:text-slate-400 truncate">
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${accents[accent] || accents.indigo} flex items-center justify-center shrink-0`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
};
