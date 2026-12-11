import { Wallet } from 'lucide-react';

export const AuthLayout = ({ title, subtitle, children }) => {
  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1120]">
      {/* Left branding panel on desktop */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-[#4F46E5] via-[#6366F1] to-[#8B5CF6] p-12 text-white flex-col justify-between">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-violet-400/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
            <Wallet className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight">SpendWise</span>
            <p className="text-xs text-indigo-100">Personal Finance & Expense Analytics</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <h1 className="text-4xl font-extrabold leading-tight">
            Master every rupee, every month, effortlessly.
          </h1>
          <p className="text-indigo-100 text-base leading-relaxed">
            Record daily expenses, organize by smart categories, track monthly &amp; yearly budgets, and revisit your full financial history anytime.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="rounded-2xl bg-white/10 backdrop-blur-sm p-4 border border-white/15">
              <p className="text-2xl font-bold">100%</p>
              <p className="text-xs text-indigo-100 mt-1">MongoDB Cloud Persistence</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-sm p-4 border border-white/15">
              <p className="text-2xl font-bold">PDF &amp; CSV</p>
              <p className="text-xs text-indigo-100 mt-1">Instant Financial Exports</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-indigo-100/80">
          Secure HTTP-only cookie authentication &amp; encrypted records
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2.5 mb-8 justify-center">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white shadow-md">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold text-navy dark:text-white">SpendWise</span>
          </div>

          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-card p-7 sm:p-9">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-navy dark:text-white">{title}</h2>
              {subtitle && (
                <p className="text-sm text-muted dark:text-slate-400 mt-1.5">{subtitle}</p>
              )}
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
