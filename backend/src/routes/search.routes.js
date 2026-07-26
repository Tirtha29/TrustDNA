import { Router } from 'express';
import { search, advancedSearch } from '../controllers/search.controller.js';

const router = Router();

// GET /api/search/advanced?name=&brand=&category=&color=&material=
// (registered before '/' - distinct path, but keep advanced first for clarity)
router.get('/advanced', advancedSearch);

// GET /api/search?q=...
router.get('/', search);

export default router;
