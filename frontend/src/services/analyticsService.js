import api from './api';
import { getLocalTodayStr } from '../utils/formatDate';

export const analyticsService = {
  getDashboard: async () => {
    const { data } = await api.get('/analytics/dashboard', {
      params: { today: getLocalTodayStr() },
    });
    return data;
  },
  getMonthly: async (month, year) => {
    const { data } = await api.get('/analytics/monthly', {
      params: { month, year },
    });
    return data;
  },
  getYearly: async (year) => {
    const { data } = await api.get('/analytics/yearly', {
      params: { year },
    });
    return data;
  },
};
