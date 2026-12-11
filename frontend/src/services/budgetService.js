import api, { normalizeEntity } from './api';

export const budgetService = {
  get: async (params = {}) => {
    const { data } = await api.get('/budgets', { params });
    const payload = data.data || {};
    return {
      ...payload,
      budget: payload.budget ? normalizeEntity(payload.budget) : null,
    };
  },
  save: async (payload) => {
    const { data } = await api.post('/budgets', payload);
    return {
      success: data.success,
      message: data.message,
      budget: normalizeEntity(data.data?.budget),
    };
  },
  remove: async (id) => {
    const { data } = await api.delete(`/budgets/${id}`);
    return data;
  },
};
