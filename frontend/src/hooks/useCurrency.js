import { useAuth } from '../context/AuthContext';
import { formatCompactCurrency, formatCurrency, getCurrencyMeta } from '../utils/formatCurrency';

export const useCurrency = () => {
  const { user } = useAuth();
  const currency = user?.currency || 'INR';
  const meta = getCurrencyMeta(currency);

  return {
    currency,
    symbol: meta.symbol,
    format: (amount) => formatCurrency(amount, currency),
    formatCompact: (amount) => formatCompactCurrency(amount, currency),
  };
};
