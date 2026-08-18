import express from 'express';
import {
  confirmReceipt,
  reportDiscrepancy,
  startRecycling,
  completeRecycling,
  generateCertificate,
} from '../controllers/recyclingController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// All recycling operations require authenticated RECYCLER_ADMIN role
router.use(protect);
router.use(authorize('RECYCLER_ADMIN'));

// ── Physical Receipt ─────────────────────────────────────────────────────────
router.post('/:assetId/receipt', confirmReceipt);
router.post('/:assetId/discrepancy', reportDiscrepancy);

// ── Recycling Process ────────────────────────────────────────────────────────
router.post('/:assetId/start', startRecycling);
router.post('/:assetId/complete', completeRecycling);

// ── Automatic Digital Certification ──────────────────────────────────────────
router.post('/:assetId/generate-certificate', generateCertificate);
router.post('/:assetId/certificate', generateCertificate); // Alias for backwards compatibility

export default router;
