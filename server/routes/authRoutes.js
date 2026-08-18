import express from 'express';
import { registerUser, loginUser, getUserProfile } from '../controllers/authController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public Authentication Endpoints
router.post('/register', registerUser);
router.post('/login', loginUser);

// Protected Profile Endpoint
router.get('/me', protect, getUserProfile);

// Role Authorization Verification Routes (Testing API Enforcement)
router.get('/admin-only', protect, authorize('ORGANIZATION_ADMIN'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome Org Admin! You have accessed an ORGANIZATION_ADMIN-restricted resource.',
    user: req.user,
  });
});

router.get('/maintenance-only', protect, authorize('ORGANIZATION_ADMIN', 'MAINTENANCE_STAFF'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome Maintenance Personnel! You have accessed a MAINTENANCE_STAFF-restricted resource.',
    user: req.user,
  });
});

router.get('/recycler-only', protect, authorize('ORGANIZATION_ADMIN', 'RECYCLER_ADMIN'), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome Recycler Partner! You have accessed a RECYCLER_ADMIN-restricted resource.',
    user: req.user,
  });
});

export default router;
