import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { App as CapacitorApp } from '@capacitor/app';
import {
  BarChart3,
  CalendarDays,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PieChart,
  Plus,
  Settings,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useRefresh } from '../context/RefreshContext';
import { hapticImpact, isNativeAndroid } from '../utils/nativeBridge';
import { ExpenseFormModal } from '../components/ExpenseFormModal';
import { BottomNav } from '../components/BottomNav';
import { OfflineBanner } from '../components/OfflineBanner';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/expenses', label: 'Expense History', icon: History },
  { to: '/reports/monthly', label: 'Monthly Report', icon: PieChart },
  { to: '/reports/yearly', label: 'Yearly Report', icon: BarChart3 },
  { to: '/budgets', label: 'Budgets', icon: Target },
  { to: '/calendar', label: 'Calendar View', icon: CalendarDays },
  { to: '/settings', label: 'Profile & Settings', icon: Settings },
];

const ROUTE_TITLES = {
  '/dashboard': 'Financial Overview',
  '/expenses': 'Expense History',
  '/reports/monthly': 'Monthly Expense Report',
  '/reports/yearly': 'Yearly Expense Analytics',
  '/budgets': 'Budget Management',
  '/calendar': 'Interactive Expense Calendar',
  '/settings': 'Profile & Settings',
};

export const DashboardLayout = () => {
  const { user, logout, updateUserProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { triggerRefresh } = useRefresh();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const lastBackPressRef = useRef(0);

  const pageTitle = ROUTE_TITLES[location.pathname] || 'SpendWise';

  // Handle Android hardware back button properly
  useEffect(() => {
    if (!isNativeAndroid()) return undefined;

    let listenerHandle = null;
    const setupBackHandler = async () => {
      listenerHandle = await CapacitorApp.addListener('backButton', ({ canGoBack }) => {
        if (addModalOpen) {
          setAddModalOpen(false);
          return;
        }
        if (sidebarOpen) {
          setSidebarOpen(false);
          return;
        }
        if (location.pathname !== '/dashboard' && canGoBack) {
          navigate(-1);
          return;
        }
        if (location.pathname !== '/dashboard') {
          navigate('/dashboard');
          return;
        }

        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) {
          CapacitorApp.exitApp();
        } else {
          lastBackPressRef.current = now;
          toast('Press back again to exit SpendWise', { duration: 2000, id: 'exit-prompt' });
        }
      });
    };

    setupBackHandler();
    return () => {
      listenerHandle?.remove?.();
    };
  }, [addModalOpen, sidebarOpen, location.pathname, navigate]);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully');
      navigate('/login');
    } catch {
      toast.error('Failed to logout');
    }
  };

  const handleThemeToggle = async () => {
    hapticImpact('light');
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    try {
      await updateUserProfile({ theme: nextTheme });
    } catch {
      // silent fallback if offline
    }
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const SidebarContent = () => (
    <div className="flex flex-col h-full pt-safe pb-safe">
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center shadow-sm">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <span className="text-base font-bold text-navy dark:text-white tracking-tight">
              SpendWise
            </span>
            <span className="block text-[10px] font-medium text-muted dark:text-slate-400 uppercase tracking-wider">
              Expense Tracker
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 py-4">
        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            hapticImpact('medium');
            setAddModalOpen(true);
          }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-primary to-secondary text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Expense</span>
        </button>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-navy dark:hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex items-center gap-3 px-2">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 text-primary dark:text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-navy dark:text-white truncate">
              {user?.name}
            </p>
            <p className="text-xs text-muted dark:text-slate-400 truncate">
              {user?.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold text-danger bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/60 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1120] overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full shadow-2xl z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 pt-safe bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
          <div className="h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  hapticImpact('light');
                  setSidebarOpen(true);
                }}
                className="lg:hidden p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h1 className="text-lg sm:text-xl font-bold text-navy dark:text-white truncate">
                {pageTitle}
              </h1>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleThemeToggle}
                className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  hapticImpact('medium');
                  setAddModalOpen(true);
                }}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl bg-primary hover:bg-primary-700 text-white text-sm font-semibold shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add Expense</span>
              </button>
            </div>
          </div>
          <OfflineBanner />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-28 lg:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <BottomNav onAddExpense={() => setAddModalOpen(true)} />

      <ExpenseFormModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onSuccess={() => triggerRefresh()}
      />
    </div>
  );
};
