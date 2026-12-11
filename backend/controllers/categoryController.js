import Category from '../models/Category.js';
import Expense from '../models/Expense.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { ensureUserCategories } from '../services/authService.js';

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await ensureUserCategories(req.user._id);
  res.status(200).json({
    success: true,
    count: categories.length,
    categories,
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, icon = 'Tag', color = '#4F46E5' } = req.body;

  if (!name?.trim()) {
    throw new AppError('Category name is required', 400);
  }

  const trimmedName = name.trim();
  const existing = await Category.findOne({
    userId: req.user._id,
    name: { $regex: `^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
  });

  if (existing) {
    throw new AppError('Category with this name already exists', 409);
  }

  const category = await Category.create({
    userId: req.user._id,
    name: trimmedName,
    icon: icon.trim() || 'Tag',
    color: color.trim() || '#4F46E5',
    isDefault: false,
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully',
    category,
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  const { name, icon, color } = req.body;
  const oldName = category.name;

  if (name !== undefined && name.trim() && name.trim() !== oldName) {
    const trimmedName = name.trim();
    const duplicate = await Category.findOne({
      _id: { $ne: category._id },
      userId: req.user._id,
      name: { $regex: `^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });
    if (duplicate) {
      throw new AppError('Another category with this name already exists', 409);
    }
    category.name = trimmedName;
    // Keep historical expenses aligned when renaming a category
    await Expense.updateMany(
      { userId: req.user._id, category: oldName },
      { $set: { category: trimmedName } }
    );
  }

  if (icon !== undefined) {
    category.icon = icon.trim() || 'Tag';
  }
  if (color !== undefined) {
    category.color = color.trim() || '#4F46E5';
  }

  await category.save();

  res.status(200).json({
    success: true,
    message: 'Category updated successfully',
    category,
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  if (category.name === 'Other') {
    throw new AppError('The default "Other" category cannot be deleted', 400);
  }

  await Category.deleteOne({ _id: category._id });

  res.status(200).json({
    success: true,
    message: 'Category deleted successfully',
    id: req.params.id,
  });
});
