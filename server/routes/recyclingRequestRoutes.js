import express from 'express';
import {
  createRequest,
  getOrgRequests,
  getRequestById,
  cancelRequest,
  getIncomingRequests,
  acceptRequest,
  rejectRequest,
} from '../controllers/recyclingRequestController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * Recycling Request Routes — Phase 3
 *
 * ADMIN  — can create, list (own org), view, and cancel (PENDING only)
 * RECYCLER — can list incoming (own company), view, accept, reject
 *
 * Authorization notes:
 *   - ADMIN requests are scoped to req.user.organization
 *   - RECYCLER requests are scoped via resolveRecyclerCompany() in the controller,
 *     which supports both recyclerCompany ref (Phase 4+) and legacy user-based lookup
 */

// ── Organization Admin routes ──────────────────────────────────────────
// POST /api/recycling-requests             — create request for a RETIRED asset
// GET  /api/recycling-requests             — list own org's requests
router
  .route('/')
  .post(protect, authorize('ORGANIZATION_ADMIN'), createRequest)
  .get(protect, authorize('ORGANIZATION_ADMIN'), getOrgRequests);

// ── Recycler Admin routes ──────────────────────────────────────────────
// GET  /api/recycling-requests/recycler/incoming  — incoming requests for this recycler company
// NOTE: This must come BEFORE /:id to avoid being swallowed by the param route
router.get(
  '/recycler/incoming',
  protect,
  authorize('RECYCLER_ADMIN'),
  getIncomingRequests
);

// ── Shared: view single request ────────────────────────────────────────
// GET  /api/recycling-requests/:id         — ORGANIZATION_ADMIN (own org) | RECYCLER_ADMIN (own company)
router.get(
  '/:id',
  protect,
  authorize('ORGANIZATION_ADMIN', 'RECYCLER_ADMIN'),
  getRequestById
);

// ── Organization Admin: cancel PENDING request ─────────────────────────
// DELETE /api/recycling-requests/:id       — cancel (PENDING only, asset stays RETIRED)
router.delete(
  '/:id',
  protect,
  authorize('ORGANIZATION_ADMIN'),
  cancelRequest
);

// ── Recycler Admin: accept / reject ───────────────────────────────────
// POST /api/recycling-requests/:id/accept
// POST /api/recycling-requests/:id/reject
router.post(
  '/:id/accept',
  protect,
  authorize('RECYCLER_ADMIN'),
  acceptRequest
);

router.post(
  '/:id/reject',
  protect,
  authorize('RECYCLER_ADMIN'),
  rejectRequest
);

export default router;
