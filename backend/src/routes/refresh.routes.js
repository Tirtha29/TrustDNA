import { Router } from 'express';
import { refresh } from '../controllers/refresh.controller.js';

const router = Router();

// POST /api/refresh  (optional body: { "dataset": "master_product", "folder": "processed" })
router.post('/', refresh);

export default router;
