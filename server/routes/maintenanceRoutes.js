import express from 'express';
import {
  reportProblem,
  getMaintenanceRequests,
  getMaintenanceRequestById,
  startInspection,
  submitInspection,
  completeRepair,
  approveRetirement,
  returnForReview,
  backfillOrganization,
} from '../controllers/maintenanceController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// ── Migration helper (run once after Phase 2 deployment) ─────────────────────
router.post(
  '/admin/backfill-org',
  protect,
  authorize('ORGANIZATION_ADMIN'),
  backfillOrganization
);

// ── Phase 2 Maintenance Workflow Routes ──────────────────────────────────────

// Organization Admin: Report problem on an ACTIVE asset
// ACTIVE → MAINTENANCE_PENDING
router.post(
  '/report/:assetId',
  protect,
  authorize('ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF'),
  reportProblem
);

// Maintenance Staff + Admin: List all org-scoped maintenance requests
router.get(
  '/',
  protect,
  authorize('ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF'),
  getMaintenanceRequests
);

// Maintenance Staff + Admin: Get single maintenance request by ID
router.get(
  '/:id',
  protect,
  authorize('ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF'),
  getMaintenanceRequestById
);

// Maintenance Staff: Start inspection
// Asset: MAINTENANCE_PENDING → UNDER_INSPECTION
router.post(
  '/:id/start',
  protect,
  authorize('MAINTENANCE_STAFF'),
  startInspection
);

// Maintenance Staff: Submit inspection results + REPAIR/RECYCLE decision
// REPAIR: Asset → REPAIR_IN_PROGRESS
// RECYCLE: Asset → RECYCLE_RECOMMENDED
router.post(
  '/:id/inspect',
  protect,
  authorize('MAINTENANCE_STAFF'),
  submitInspection
);

// Maintenance Staff: Mark repair as complete
// Asset: REPAIR_IN_PROGRESS → REPAIRED → ACTIVE
router.post(
  '/:id/repair/complete',
  protect,
  authorize('MAINTENANCE_STAFF'),
  completeRepair
);

// Organization Admin: Approve retirement after maintenance recommends recycling
// Asset: RECYCLE_RECOMMENDED → RETIREMENT_PENDING → RETIRED
// RETIRED is the Phase 3 entry point for recycler workflow
router.post(
  '/:id/retire/approve',
  protect,
  authorize('ORGANIZATION_ADMIN'),
  approveRetirement
);

// Organization Admin: Return recycling recommendation for review
// Asset: RECYCLE_RECOMMENDED → UNDER_INSPECTION
router.post(
  '/:id/retire/return-review',
  protect,
  authorize('ORGANIZATION_ADMIN'),
  returnForReview
);

export default router;
