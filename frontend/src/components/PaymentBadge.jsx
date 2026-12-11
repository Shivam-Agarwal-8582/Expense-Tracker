import { Banknote, Building2, CreditCard, Landmark, Smartphone, Wallet } from 'lucide-react';

const METHOD_META = {
  UPI: { icon: Smartphone, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-300' },
  Cash: { icon: Banknote, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300' },
  'Credit Card': { icon: CreditCard, color: 'text-violet-600 bg-violet-50 dark:bg-violet-950/60 dark:text-violet-300' },
  'Debit Card': { icon: Wallet, color: 'text-sky-600 bg-sky-50 dark:bg-sky-950/60 dark:text-sky-300' },
  'Net Banking': { icon: Landmark, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-300' },
  Other: { icon: Building2, color: 'text-slate-600 bg-slate-100 dark:bg-slate-800 dark:text-slate-300' },
};

export const PaymentBadge = ({ method = 'Other' }) => {
  const meta = METHOD_META[method] || METHOD_META.Other;
  const Icon = meta.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ${meta.color}`}>
      <Icon className="w-3.5 h-3.5" />
      <span>{method}</span>
    </span>
  );
};
