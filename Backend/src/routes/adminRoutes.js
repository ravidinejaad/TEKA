import express from 'express';
import {
  getSystemAnalytics,
  getDashboardSummary,
  getTeacherRankings,
  getStudentActivity,
  getSystemHealth,
  getAllUsers,
  deleteUser,
  getAllCategories,
  createCategory,
  deleteCategory
} from '../controllers/adminController.js';
import { verifyToken, authorize } from '../middleware/auth.js';
import { paginationValidation } from '../middleware/validation.js';

const router = express.Router();

// Admin only routes
router.get('/analytics', verifyToken, authorize('admin'), getSystemAnalytics);
router.get('/dashboard', verifyToken, authorize('admin'), getDashboardSummary);
router.get('/teachers/rankings', verifyToken, authorize('admin'), paginationValidation, getTeacherRankings);
router.get('/students/activity', verifyToken, authorize('admin'), paginationValidation, getStudentActivity);
router.get('/health', verifyToken, authorize('admin'), getSystemHealth);

// User management
router.get('/users', verifyToken, authorize('admin'), getAllUsers);
router.delete('/users/:id', verifyToken, authorize('admin'), deleteUser);

// Category management
router.get('/categories', verifyToken, authorize('admin'), getAllCategories);
router.post('/categories', verifyToken, authorize('admin'), createCategory);
router.delete('/categories/:id', verifyToken, authorize('admin'), deleteCategory);

export default router;
