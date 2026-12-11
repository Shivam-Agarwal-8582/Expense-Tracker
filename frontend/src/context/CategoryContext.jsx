import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { categoryService } from '../services/categoryService';
import { useAuth } from './AuthContext';

const CategoryContext = createContext();

export const CategoryProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchCategories = useCallback(async () => {
    if (!isAuthenticated) {
      setCategories([]);
      return;
    }
    setLoading(true);
    try {
      const data = await categoryService.getAll();
      setCategories(data.categories || []);
    } catch {
      // handled gracefully by caller if needed
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const addCategory = async (payload) => {
    const data = await categoryService.create(payload);
    setCategories((prev) => [...prev, data.category]);
    return data.category;
  };

  const editCategory = async (id, payload) => {
    const data = await categoryService.update(id, payload);
    setCategories((prev) =>
      prev.map((c) => (c._id === id ? data.category : c))
    );
    return data.category;
  };

  const removeCategory = async (id) => {
    await categoryService.remove(id);
    setCategories((prev) => prev.filter((c) => c._id !== id));
  };

  const getCategoryMeta = useCallback(
    (name) => {
      return (
        categories.find((c) => c.name === name) || {
          name,
          icon: 'Tag',
          color: '#64748B',
        }
      );
    },
    [categories]
  );

  return (
    <CategoryContext.Provider
      value={{
        categories,
        loading,
        fetchCategories,
        addCategory,
        editCategory,
        removeCategory,
        getCategoryMeta,
      }}
    >
      {children}
    </CategoryContext.Provider>
  );
};

export const useCategories = () => {
  const ctx = useContext(CategoryContext);
  if (!ctx) throw new Error('useCategories must be used within CategoryProvider');
  return ctx;
};
