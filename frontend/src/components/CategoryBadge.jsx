import { useCategories } from '../context/CategoryContext';
import { CategoryIcon } from './CategoryIcon';

export const CategoryBadge = ({ category, size = 'sm' }) => {
  const { getCategoryMeta } = useCategories();
  const meta = getCategoryMeta(category);
  const color = meta.color || '#4F46E5';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ${
        size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
      }`}
      style={{
        backgroundColor: `${color}18`,
        color,
      }}
    >
      <CategoryIcon name={meta.icon} className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      <span>{category}</span>
    </span>
  );
};
