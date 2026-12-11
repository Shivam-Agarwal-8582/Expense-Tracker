import api from './api';

export const budgetService = {
  get: async (params = {}) => {
    const { data } = await api.get('/budgets', { params });
    return data;
  },
  save: async (payload) => {
    const { data } = await api.post('/budgets', payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/budgets/${id}`);
    return data;
  },
};
