import express from 'express';
import {
  createExpense,
  deleteExpense,
  getExpenseById,
  getExpenses,
  updateExpense,
} from '../controllers/expenseController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/').post(createExpense).get(getExpenses);
router.route('/:id').get(getExpenseById).put(updateExpense).delete(deleteExpense);

export default router;
