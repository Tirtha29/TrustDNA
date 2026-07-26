import { Router } from 'express';
import { getReviews } from '../controllers/review.controller.js';

const router = Router();

// GET /api/reviews/:id  (id = product_id)
router.get('/:id', getReviews);

export default router;
