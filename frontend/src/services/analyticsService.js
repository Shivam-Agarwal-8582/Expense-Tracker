import api, { normalizeEntity } from './api';
import { getLocalTodayStr } from '../utils/formatDate';

export const analyticsService = {
  getDashboard: async () => {
    const { data } = await api.get('/analytics/dashboard', {
      params: { today: getLocalTodayStr() },
    });
    const payload = data.data || {};
    return {
      ...payload,
      recentTransactions: (payload.recentTransactions || []).map(normalizeEntity),
    };
  },
  getMonthly: async (month, year) => {
    const { data } = await api.get('/analytics/monthly', {
      params: { month, year },
    });
    const payload = data.data || {};
    return {
      ...payload,
      dateGroups: (payload.dateGroups || []).map((g) => ({
        ...g,
        expenses: (g.expenses || []).map(normalizeEntity),
      })),
    };
  },
  getYearly: async (year) => {
    const { data } = await api.get('/analytics/yearly', {
      params: { year },
    });
    return data.data || {};
  },
};
