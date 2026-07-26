import { Router } from 'express';
import {
  getStatus,
  getStatusSummary,
  getDatasetStatus,
  getStatusWarnings,
} from '../controllers/status.controller.js';

const router = Router();

// GET /api/status - Full comprehensive status report
router.get('/', getStatus);

// GET /api/status/summary - Lightweight summary
router.get('/summary', getStatusSummary);

// GET /api/status/datasets - Detailed dataset information
router.get('/datasets', getDatasetStatus);

// GET /api/status/warnings - Only warnings and missing files
router.get('/warnings', getStatusWarnings);

export default router;
