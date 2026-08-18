import express from 'express';
import {
  getCertificateById,
  downloadCertificatePDF,
  getCertificateByAsset,
  getMyCertificates,
  verifyCertificatePublic,
} from '../controllers/certificateController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// ── Public Verification Route (QR Code & Public Certificate Validation) ───────
router.get('/verify/:certificateNumber', verifyCertificatePublic);

// ── Protected Certificate Routes ──────────────────────────────────────────────
router.use(protect);

// Get my certificates (Organization Admin / Recycler Admin / Controller)
router.get(
  '/my',
  authorize('ORGANIZATION_ADMIN', 'RECYCLER_ADMIN', 'CONTROLLER'),
  getMyCertificates
);

// Get certificate for a specific Asset ID
router.get(
  '/asset/:assetId',
  authorize('ORGANIZATION_ADMIN', 'RECYCLER_ADMIN', 'CONTROLLER'),
  getCertificateByAsset
);

// View single certificate metadata
router.get(
  '/:id',
  authorize('ORGANIZATION_ADMIN', 'RECYCLER_ADMIN', 'CONTROLLER'),
  getCertificateById
);

// Download certificate PDF document
router.get(
  '/:id/download',
  authorize('ORGANIZATION_ADMIN', 'RECYCLER_ADMIN', 'CONTROLLER'),
  downloadCertificatePDF
);

export default router;
