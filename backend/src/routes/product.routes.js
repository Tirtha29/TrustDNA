import { Router } from 'express';
import { listProducts, getProduct, getProductsBatch } from '../controllers/product.controller.js';

const router = Router();

// GET /api/products
router.get('/', listProducts);

// GET /api/products/batch?ids=P00001,P00002  (must precede /:id)
router.get('/batch', getProductsBatch);

// GET /api/products/:id
router.get('/:id', getProduct);

export default router;
