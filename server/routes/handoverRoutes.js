/**
 * handoverRoutes.js — Phase 4
 *
 * Route layout:
 *
 * RECYCLER Admin:
 *   POST /api/handover/:requestId/assign          — assign collector to ACCEPTED request
 *   POST /api/handover/:id/schedule               — schedule/reschedule pickup time
 *   POST /api/handover/:id/reassign               — reassign collector (before PICKUP_STARTED)
 *   GET  /api/handover/recycler                   — all assignments for this recycler company
 *   GET  /api/handover/recycler/collectors        — all COLLECTORs in this company
 *
 * COLLECTOR:
 *   GET  /api/handover/collector/my               — this collector's own assignments
 *   POST /api/handover/:id/acknowledge            — acknowledge job
 *   POST /api/handover/:id/start-pickup           — start pickup
 *   POST /api/handover/:id/confirm-collection     — confirm physical collection → Asset COLLECTED
 *   POST /api/handover/:id/start-transit          — start transit (IN_TRANSIT on assignment only)
 *   POST /api/handover/:id/confirm-delivery       — confirm delivery → Asset HANDED_OVER
 *
 * Shared:
 *   GET  /api/handover/:id                        — single assignment (RECYCLER or COLLECTOR with ownership)
 *
 * IMPORTANT: Static sub-paths (recycler, recycler/collectors, collector/my) MUST come
 * before the /:id param route to avoid route conflicts.
 */

import express from 'express';
import {
  assignCollector,
  schedulePickup,
  reassignCollector,
  getRecyclerAssignments,
  getCompanyCollectors,
  getCollectorAssignments,
  getAssignmentById,
  getAssignmentByAssetId,
  acknowledgeAssignment,
  startPickup,
  confirmCollection,
  startTransit,
  confirmDelivery,
} from '../controllers/handoverController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// ── RECYCLER Admin: static paths first ───────────────────────────────────────
router.get('/recycler/collectors', protect, authorize('RECYCLER_ADMIN'), getCompanyCollectors);
router.get('/recycler', protect, authorize('RECYCLER_ADMIN'), getRecyclerAssignments);

// ── COLLECTOR (Recycler Staff): static paths first ────────────────────────────
router.get('/collector/my', protect, authorize('RECYCLER_STAFF'), getCollectorAssignments);

// ── Tracking by Asset ID: Org Admin, Recycler Admin, Recycler Staff ────────────
router.get('/asset/:assetId', protect, authorize('ORGANIZATION_ADMIN', 'RECYCLER_ADMIN', 'RECYCLER_STAFF'), getAssignmentByAssetId);

// ── RECYCLER Admin: assign collector to an ACCEPTED request ──────────────────
router.post('/:requestId/assign', protect, authorize('RECYCLER_ADMIN'), assignCollector);

// ── Shared: single assignment by ID ──────────────────────────────────────────
router.get('/:id', protect, authorize('ORGANIZATION_ADMIN', 'RECYCLER_ADMIN', 'RECYCLER_STAFF'), getAssignmentById);

// ── RECYCLER Admin: manage assignment ────────────────────────────────────────
router.post('/:id/schedule', protect, authorize('RECYCLER_ADMIN'), schedulePickup);
router.post('/:id/reassign', protect, authorize('RECYCLER_ADMIN'), reassignCollector);

// ── COLLECTOR (Recycler Staff): lifecycle transitions ────────────────────────
router.post('/:id/acknowledge', protect, authorize('RECYCLER_STAFF'), acknowledgeAssignment);
router.post('/:id/start-pickup', protect, authorize('RECYCLER_STAFF'), startPickup);
router.post('/:id/confirm-collection', protect, authorize('RECYCLER_STAFF'), confirmCollection);
router.post('/:id/start-transit', protect, authorize('RECYCLER_STAFF'), startTransit);
router.post('/:id/confirm-delivery', protect, authorize('RECYCLER_STAFF'), confirmDelivery);

export default router;
