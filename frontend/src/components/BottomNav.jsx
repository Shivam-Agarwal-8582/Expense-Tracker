import { NavLink, useLocation } from 'react-router-dom';
import { History, Home, PieChart, Plus, User } from 'lucide-react';
import { hapticImpact } from '../utils/nativeBridge';

export const BottomNav = ({ onAddExpense }) => {
  const location = useLocation();
  const isReportsActive = location.pathname.startsWith('/reports');

  const navLinkClass = (isActive) =>
    `flex flex-col items-center justify-center gap-1 py-1.5 px-2 min-w-[56px] min-h-[44px] rounded-xl transition-all ${
      isActive
        ? 'text-primary dark:text-indigo-400 font-semibold'
        : 'text-slate-500 dark:text-slate-400 hover:text-navy dark:hover:text-slate-200'
    }`;

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200/80 dark:border-slate-800 pb-safe shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
    >
      <div className="flex items-center justify-around h-16 px-2 max-w-lg mx-auto">
        <NavLink
          to="/dashboard"
          onClick={() => hapticImpact('light')}
          className={({ isActive }) => navLinkClass(isActive)}
        >
          <Home className="w-5 h-5" />
          <span className="text-[11px] leading-none">Home</span>
        </NavLink>

        <NavLink
          to="/expenses"
          onClick={() => hapticImpact('light')}
          className={({ isActive }) => navLinkClass(isActive)}
        >
          <History className="w-5 h-5" />
          <span className="text-[11px] leading-none">History</span>
        </NavLink>

        <button
          type="button"
          onClick={() => {
            hapticImpact('medium');
            onAddExpense();
          }}
          aria-label="Add Expense"
          className="-mt-6 flex flex-col items-center justify-center group"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-secondary text-white shadow-lg shadow-primary/30 flex items-center justify-center group-active:scale-95 transition-transform ring-4 ring-white dark:ring-slate-900">
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </div>
          <span className="text-[10px] font-semibold text-primary dark:text-indigo-400 mt-1 leading-none">
            Add
          </span>
        </button>

        <NavLink
          to="/reports/monthly"
          onClick={() => hapticImpact('light')}
          className={() => navLinkClass(isReportsActive)}
        >
          <PieChart className="w-5 h-5" />
          <span className="text-[11px] leading-none">Reports</span>
        </NavLink>

        <NavLink
          to="/settings"
          onClick={() => hapticImpact('light')}
          className={({ isActive }) => navLinkClass(isActive)}
        >
          <User className="w-5 h-5" />
          <span className="text-[11px] leading-none">Profile</span>
        </NavLink>
      </div>
    </nav>
  );
};
