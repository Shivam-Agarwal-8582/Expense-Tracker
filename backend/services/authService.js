import Category from '../models/Category.js';
import { DEFAULT_CATEGORIES } from '../utils/defaultCategories.js';

export const seedDefaultCategories = async (userId) => {
  const docs = DEFAULT_CATEGORIES.map((cat) => ({
    ...cat,
    userId,
  }));
  try {
    await Category.insertMany(docs, { ordered: false });
  } catch (err) {
    // Ignore duplicate key errors if some categories already exist
    if (err.code !== 11000) {
      throw err;
    }
  }
};

export const ensureUserCategories = async (userId) => {
  const count = await Category.countDocuments({ userId });
  if (count === 0) {
    await seedDefaultCategories(userId);
  }
  return Category.find({ userId }).sort({ isDefault: -1, name: 1 });
};

export const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  currency: user.currency || 'INR',
  theme: user.theme || 'light',
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});
