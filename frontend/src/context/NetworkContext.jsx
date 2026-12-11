import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Network } from '@capacitor/network';
import { Preferences } from '@capacitor/preferences';
import toast from 'react-hot-toast';
import { expenseService } from '../services/expenseService';
import { useAuth } from './AuthContext';
import { useRefresh } from './RefreshContext';
import { hapticNotification, isNativePlatform } from '../utils/nativeBridge';

const PENDING_EXPENSES_KEY = 'spendwise_pending_expenses';
const EXPENSE_DRAFT_KEY = 'spendwise_unsaved_expense_draft';

const NetworkContext = createContext();

const generateRequestId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

export const NetworkProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { triggerRefresh } = useRefresh();

  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingExpenses, setPendingExpenses] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [unsavedDraft, setUnsavedDraft] = useState(null);
  const syncingRef = useRef(false);

  // Load persisted native pending queue on startup
  useEffect(() => {
    const loadStored = async () => {
      if (!isNativePlatform()) return;
      try {
        const [{ value: pendingRaw }, { value: draftRaw }] = await Promise.all([
          Preferences.get({ key: PENDING_EXPENSES_KEY }),
          Preferences.get({ key: EXPENSE_DRAFT_KEY }),
        ]);
        if (pendingRaw) setPendingExpenses(JSON.parse(pendingRaw));
        if (draftRaw) setUnsavedDraft(JSON.parse(draftRaw));
      } catch {
        // ignore corrupted storage
      }
    };
    loadStored();
  }, []);

  const persistPending = async (list) => {
    setPendingExpenses(list);
    if (isNativePlatform()) {
      try {
        await Preferences.set({
          key: PENDING_EXPENSES_KEY,
          value: JSON.stringify(list),
        });
      } catch {
        // ignore
      }
    }
  };

  const saveFormDraft = useCallback(async (draft) => {
    setUnsavedDraft(draft);
    if (isNativePlatform()) {
      try {
        await Preferences.set({
          key: EXPENSE_DRAFT_KEY,
          value: JSON.stringify(draft),
        });
      } catch {
        // ignore
      }
    }
  }, []);

  const clearFormDraft = useCallback(async () => {
    setUnsavedDraft(null);
    if (isNativePlatform()) {
      try {
        await Preferences.remove({ key: EXPENSE_DRAFT_KEY });
      } catch {
        // ignore
      }
    }
  }, []);

  const queueOfflineExpense = useCallback(
    async (payload) => {
      const item = {
        ...payload,
        clientRequestId: payload.clientRequestId || generateRequestId(),
        queuedAt: new Date().toISOString(),
      };
      const next = [...pendingExpenses, item];
      await persistPending(next);
      return item;
    },
    [pendingExpenses]
  );

  const syncPendingExpenses = useCallback(async () => {
    if (!isOnline || !isAuthenticated || syncingRef.current || pendingExpenses.length === 0) {
      return;
    }

    syncingRef.current = true;
    setSyncing(true);
    const remaining = [];
    let syncedCount = 0;

    for (const item of pendingExpenses) {
      try {
        await expenseService.create(item);
        syncedCount += 1;
      } catch (err) {
        if (err.isNetworkError) {
          remaining.push(item);
        } else {
          // Validation error on queued item: keep or drop? Drop invalid to prevent infinite loop
          toast.error(`Skipped queued expense "${item.title}": ${err.message}`);
        }
      }
    }

    await persistPending(remaining);
    syncingRef.current = false;
    setSyncing(false);

    if (syncedCount > 0) {
      hapticNotification('success');
      toast.success(
        `Synced ${syncedCount} offline ${syncedCount === 1 ? 'expense' : 'expenses'} to MongoDB`
      );
      triggerRefresh();
    }
  }, [isOnline, isAuthenticated, pendingExpenses, triggerRefresh]);

  // Listen to Capacitor Network & browser online/offline events
  useEffect(() => {
    let listenerHandle = null;

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      toast.error('You are offline. Changes will be queued until connection returns.', {
        id: 'offline-toast',
      });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const initCapacitorNetwork = async () => {
      if (!isNativePlatform()) return;
      try {
        const status = await Network.getStatus();
        setIsOnline(status.connected);
        listenerHandle = await Network.addListener('networkStatusChange', (next) => {
          setIsOnline(next.connected);
          if (!next.connected) {
            toast.error('Internet connection lost. Offline mode active.', {
              id: 'offline-toast',
            });
          } else {
            toast.success('Back online!', { id: 'online-toast' });
          }
        });
      } catch {
        // Fallback to window listeners
      }
    };

    initCapacitorNetwork();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      listenerHandle?.remove?.();
    };
  }, []);

  // Auto-sync when connectivity returns and user is authenticated
  useEffect(() => {
    if (isOnline && isAuthenticated && pendingExpenses.length > 0) {
      syncPendingExpenses();
    }
  }, [isOnline, isAuthenticated, pendingExpenses.length, syncPendingExpenses]);

  return (
    <NetworkContext.Provider
      value={{
        isOnline,
        pendingExpenses,
        syncing,
        unsavedDraft,
        queueOfflineExpense,
        syncPendingExpenses,
        saveFormDraft,
        clearFormDraft,
      }}
    >
      {children}
    </NetworkContext.Provider>
  );
};

export const useNetwork = () => {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error('useNetwork must be used within NetworkProvider');
  return ctx;
};
