import { CloudOff, RefreshCw } from 'lucide-react';
import { useNetwork } from '../context/NetworkContext';

export const OfflineBanner = () => {
  const { isOnline, pendingExpenses, syncing, syncPendingExpenses } = useNetwork();

  if (isOnline && pendingExpenses.length === 0) return null;

  return (
    <div
      className={`px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-3 ${
        !isOnline
          ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border-b border-amber-200 dark:border-amber-900'
          : 'bg-indigo-50 dark:bg-indigo-950/50 text-primary dark:text-indigo-300 border-b border-indigo-200 dark:border-indigo-900'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <CloudOff className="w-4 h-4 shrink-0" />
        <span className="truncate">
          {!isOnline
            ? `Offline mode — ${
                pendingExpenses.length > 0
                  ? `${pendingExpenses.length} expense(s) waiting to sync`
                  : 'new expenses will queue safely until connected'
              }`
            : `${pendingExpenses.length} offline expense(s) ready to sync to MongoDB`}
        </span>
      </div>

      {isOnline && pendingExpenses.length > 0 && (
        <button
          type="button"
          onClick={syncPendingExpenses}
          disabled={syncing}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-primary text-white font-semibold shrink-0 disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Syncing...' : 'Sync Now'}</span>
        </button>
      )}
    </div>
  );
};
