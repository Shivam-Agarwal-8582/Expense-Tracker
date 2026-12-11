import {
  Briefcase,
  Car,
  Coffee,
  Dumbbell,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Music,
  Plane,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  Utensils,
} from 'lucide-react';

const ICON_MAP = {
  Utensils,
  ShoppingCart,
  Car,
  ShoppingBag,
  Film,
  HeartPulse,
  GraduationCap,
  Receipt,
  Home,
  Plane,
  Sparkles,
  Tag,
  Coffee,
  Smartphone,
  Gift,
  Briefcase,
  Dumbbell,
  Music,
};

export const CategoryIcon = ({ name = 'Tag', className = 'w-4 h-4', style }) => {
  const IconComponent = ICON_MAP[name] || Tag;
  return <IconComponent className={className} style={style} />;
};
