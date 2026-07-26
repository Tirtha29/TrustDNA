import { Router } from 'express';
import healthRoutes from './health.routes.js';
import statusRoutes from './status.routes.js';
import productRoutes from './product.routes.js';
import categoryRoutes from './category.routes.js';
import filterRoutes from './filter.routes.js';
import searchRoutes from './search.routes.js';
import reviewRoutes from './review.routes.js';
import trustRoutes from './trust.routes.js';
import deliveryRoutes from './delivery.routes.js';
import recommendationRoutes from './recommendation.routes.js';
import refreshRoutes from './refresh.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/status', statusRoutes);
router.use('/products', productRoutes);
router.use('/categories', categoryRoutes);
router.use('/filters', filterRoutes);
router.use('/search', searchRoutes);
router.use('/reviews', reviewRoutes);
router.use('/trust', trustRoutes);
router.use('/delivery', deliveryRoutes);
router.use('/recommendations', recommendationRoutes);
router.use('/refresh', refreshRoutes);

export default router;
