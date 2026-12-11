import api, { normalizeEntity } from './api';

export const expenseService = {
  getAll: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await api.get('/expenses', { params: cleanParams });
    const payload = data.data || {};
    return {
      ...payload,
      expenses: (payload.expenses || []).map(normalizeEntity),
    };
  },
  create: async (payload) => {
    const { data } = await api.post('/expenses', {
      ...payload,
      expenseDate: payload.expenseDate || payload.date,
    });
    return {
      success: data.success,
      message: data.message,
      expense: normalizeEntity(data.data?.expense),
    };
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/expenses/${id}`, {
      ...payload,
      expenseDate: payload.expenseDate || payload.date,
    });
    return {
      success: data.success,
      message: data.message,
      expense: normalizeEntity(data.data?.expense),
    };
  },
  remove: async (id) => {
    const { data } = await api.delete(`/expenses/${id}`);
    return data;
  },
};
