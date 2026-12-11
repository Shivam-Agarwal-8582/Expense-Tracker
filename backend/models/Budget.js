import mongoose from 'mongoose';

const categoryBudgetSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
    },
    limit: {
      type: Number,
      required: [true, 'Category budget limit is required'],
      min: [0, 'Budget limit cannot be negative'],
    },
  },
  { _id: false }
);

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    month: {
      type: Number,
      required: [true, 'Month is required'],
      min: [1, 'Month must be between 1 and 12'],
      max: [12, 'Month must be between 1 and 12'],
    },
    year: {
      type: Number,
      required: [true, 'Year is required'],
      min: [2000, 'Year must be 2000 or later'],
      max: [2100, 'Year must be 2100 or earlier'],
    },
    totalBudget: {
      type: Number,
      required: [true, 'Total monthly budget is required'],
      min: [0, 'Total budget cannot be negative'],
    },
    categoryBudgets: {
      type: [categoryBudgetSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

budgetSchema.index({ userId: 1, year: 1, month: 1 }, { unique: true });

const Budget = mongoose.model('Budget', budgetSchema);
export default Budget;
