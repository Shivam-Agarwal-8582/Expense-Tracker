import api, { normalizeEntity } from './api';

export const categoryService = {
  getAll: async () => {
    const { data } = await api.get('/categories');
    const payload = data.data || {};
    return {
      ...payload,
      categories: (payload.categories || []).map(normalizeEntity),
    };
  },
  create: async (payload) => {
    const { data } = await api.post('/categories', payload);
    return {
      success: data.success,
      message: data.message,
      category: normalizeEntity(data.data?.category),
    };
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/categories/${id}`, payload);
    return {
      success: data.success,
      message: data.message,
      category: normalizeEntity(data.data?.category),
    };
  },
  remove: async (id) => {
    const { data } = await api.delete(`/categories/${id}`);
    return data;
  },
};
