import { Router } from 'express';
import { getFilters } from '../controllers/filter.controller.js';

const router = Router();

// GET /api/filters
router.get('/', getFilters);

export default router;
