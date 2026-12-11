import express from 'express';
import {
  category,
  daily,
  dashboard,
  monthly,
  weekly,
  yearly,
} from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/dashboard', dashboard);
router.get('/daily', daily);
router.get('/weekly', weekly);
router.get('/monthly', monthly);
router.get('/yearly', yearly);
router.get('/category', category);

export default router;
