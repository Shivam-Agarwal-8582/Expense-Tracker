import express from 'express';
import {
  createOrUpsertBudget,
  deleteBudget,
  getBudgets,
  updateBudget,
} from '../controllers/budgetController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.route('/').post(createOrUpsertBudget).get(getBudgets);
router.route('/:id').put(updateBudget).delete(deleteBudget);

export default router;
