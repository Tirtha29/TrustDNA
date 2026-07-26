import { Router } from 'express';
import { getTrust } from '../controllers/trust.controller.js';

const router = Router();

// GET /api/trust/:id  (id = product_id)
router.get('/:id', getTrust);

export default router;
