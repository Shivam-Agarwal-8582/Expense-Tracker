import { CURRENCIES } from './constants';

export const getCurrencyMeta = (currencyCode = 'INR') => {
  return CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
};

export const formatCurrency = (amount, currencyCode = 'INR') => {
  const value = Number(amount) || 0;
  const meta = getCurrencyMeta(currencyCode);

  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency: meta.code,
      minimumFractionDigits: value % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${meta.symbol}${value.toLocaleString('en-IN')}`;
  }
};

export const formatCompactCurrency = (amount, currencyCode = 'INR') => {
  const value = Number(amount) || 0;
  const meta = getCurrencyMeta(currencyCode);

  if (Math.abs(value) >= 100000 && currencyCode === 'INR') {
    return `${meta.symbol}${(value / 100000).toFixed(1)}L`;
  }
  if (Math.abs(value) >= 1000) {
    return `${meta.symbol}${(value / 1000).toFixed(1)}k`;
  }
  return formatCurrency(value, currencyCode);
};
