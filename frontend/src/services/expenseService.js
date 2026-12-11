import api from './api';

export const expenseService = {
  getAll: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await api.get('/expenses', { params: cleanParams });
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/expenses', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/expenses/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/expenses/${id}`);
    return data;
  },
};
