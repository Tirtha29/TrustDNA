import { Router } from 'express';
import { getDelivery } from '../controllers/delivery.controller.js';

const router = Router();

// GET /api/delivery/:id  (id = product_id)
router.get('/:id', getDelivery);

export default router;
