import express from 'express';
import {
  createRecycler,
  getRecyclers,
  getRecyclerById,
  updateRecycler,
  verifyRecycler,
  suspendRecycler,
} from '../controllers/recyclerController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/securityMiddleware.js';

const router = express.Router();

/**
 * Recycler Registry Routes
 * ADMIN — full CRUD access (create, read, update, verify, suspend)
 * MAINTENANCE, AUDITOR — read-only access (view list and details for handover decisions / auditing)
 * RECYCLER — blocked from registry (they manage their own portal via /api/assets/recycler/handovers)
 */
router
  .route('/')
  .post(protect, authorize('CONTROLLER'), createRecycler)
  .get(protect, authorize('ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF', 'CONTROLLER'), getRecyclers);

router
  .route('/:id')
  .get(protect, authorize('ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF', 'CONTROLLER'), validateObjectId('id'), getRecyclerById)
  .put(protect, authorize('CONTROLLER', 'RECYCLER_ADMIN'), validateObjectId('id'), updateRecycler);

router.patch('/:id/verify', protect, authorize('CONTROLLER'), validateObjectId('id'), verifyRecycler);
router.patch('/:id/suspend', protect, authorize('CONTROLLER'), validateObjectId('id'), suspendRecycler);

export default router;
