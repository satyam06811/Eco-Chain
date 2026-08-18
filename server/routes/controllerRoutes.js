import express from 'express';
import { controllerLogin, getDashboardStats, getOrganizations, getRecyclers, verifyRecycler, getUsers } from '../controllers/controllerController.js';
import { protect, isController } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/login', controllerLogin);

router.get('/dashboard', protect, isController, getDashboardStats);
router.get('/organizations', protect, isController, getOrganizations);
router.get('/recyclers', protect, isController, getRecyclers);
router.put('/recyclers/:id/verify', protect, isController, verifyRecycler);
router.patch('/recyclers/:id/verify', protect, isController, verifyRecycler);
router.get('/users', protect, isController, getUsers);

export default router;
