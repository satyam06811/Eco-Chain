import express from 'express';
import { getDashboardSummary } from '../controllers/dashboardController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * GET /api/dashboard/summary
 * All authenticated roles can access the summary.
 * RECYCLER is excluded — they have their own dedicated portal at /api/assets/recycler/handovers.
 */
router.get(
  '/summary',
  protect,
  authorize('ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF'),
  getDashboardSummary
);

export default router;
