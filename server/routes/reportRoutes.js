import express from 'express';
import { generateReport, exportReportCSV } from '../controllers/reportController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * Report Routes
 * ADMIN — full report access
 * MAINTENANCE — operational reports (asset lifecycle)
 * AUDITOR — compliance / audit reports
 * RECYCLER — blocked from reports (they use their own portal)
 */
router.get('/query', protect, authorize('ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF'), generateReport);
router.get('/export/csv', protect, authorize('ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF'), exportReportCSV);

export default router;
