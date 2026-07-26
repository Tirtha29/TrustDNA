import { Router } from 'express';
import {
  getRecommendations,
  getSimilar,
  getFrequentlyBoughtTogether,
  getCustomersAlsoBought,
  getRecommended,
} from '../controllers/recommendation.controller.js';

const router = Router();

// GET /api/recommendations/:id/similar
router.get('/:id/similar', getSimilar);

// GET /api/recommendations/:id/frequently-bought-together
router.get('/:id/frequently-bought-together', getFrequentlyBoughtTogether);

// GET /api/recommendations/:id/customers-also-bought
router.get('/:id/customers-also-bought', getCustomersAlsoBought);

// GET /api/recommendations/:id/recommended
router.get('/:id/recommended', getRecommended);

// GET /api/recommendations/:id  (back-compat default = similar products)
router.get('/:id', getRecommendations);

export default router;
