import express from 'express';
import {
  createAsset,
  getAssets,
  getAssetById,
  updateAsset,
  getPublicAsset,
  retireAsset,
  collectAsset,
  handoverAsset,
  confirmReceipt,
  getRecyclerHandovers,
  recycleAsset,
  uploadCertificate,
  getAssetAuditTrail,
} from '../controllers/assetController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { validateObjectId } from '../middleware/securityMiddleware.js';

const router = express.Router();

// Public QR Code Verification Endpoint (Unprotected)
router.get('/public/:assetId', getPublicAsset);

// Recycler Portal Handovers Query & Audit Trail
router.get('/recycler/handovers', protect, authorize('RECYCLER_ADMIN'), getRecyclerHandovers);
router.get('/:id/audit', protect, validateObjectId('id'), getAssetAuditTrail);

// Workflow Routes
router.post('/:id/retire', protect, authorize('ORGANIZATION_ADMIN'), validateObjectId('id'), retireAsset);
router.post('/:id/collect', protect, authorize('RECYCLER_STAFF', 'RECYCLER_ADMIN'), validateObjectId('id'), collectAsset);
router.post('/:id/handover', protect, authorize('RECYCLER_STAFF', 'RECYCLER_ADMIN'), validateObjectId('id'), handoverAsset);
router.post('/:id/confirm-receipt', protect, authorize('RECYCLER_ADMIN'), validateObjectId('id'), confirmReceipt);
router.post('/:id/recycle', protect, authorize('RECYCLER_ADMIN'), validateObjectId('id'), recycleAsset);
router.post('/:id/certificate', protect, authorize('RECYCLER_ADMIN'), validateObjectId('id'), uploadCertificate);

// Asset CRUD Routes
router
  .route('/')
  .post(protect, authorize('ORGANIZATION_ADMIN'), createAsset)
  .get(protect, getAssets);

router
  .route('/:id')
  .get(protect, validateObjectId('id'), getAssetById)
  .put(protect, authorize('ORGANIZATION_ADMIN'), validateObjectId('id'), updateAsset);

export default router;
