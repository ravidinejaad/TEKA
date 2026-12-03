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
  updateCategory,
  deleteCategory,
  createUser,
  updateUser,
  getAllQuizzes,
  getAllClasses,
  getClassMembers,
  createClass,
  updateClass,
  deleteClass,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  publishQuiz,
  closeQuiz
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
router.post('/users', verifyToken, authorize('admin'), createUser);
router.put('/users/:id', verifyToken, authorize('admin'), updateUser);
router.delete('/users/:id', verifyToken, authorize('admin'), deleteUser);

// Class management (Full CRUD)
router.get('/classes', verifyToken, authorize('admin'), getAllClasses);
router.post('/classes', verifyToken, authorize('admin'), createClass);
router.put('/classes/:id', verifyToken, authorize('admin'), updateClass);
router.delete('/classes/:id', verifyToken, authorize('admin'), deleteClass);
router.get('/classes/:classId/members', verifyToken, authorize('admin'), getClassMembers);

// Quiz management (Full CRUD + Publish/Close)
router.get('/quizzes', verifyToken, authorize('admin'), getAllQuizzes);
router.post('/quizzes', verifyToken, authorize('admin'), createQuiz);
router.put('/quizzes/:id', verifyToken, authorize('admin'), updateQuiz);
router.delete('/quizzes/:id', verifyToken, authorize('admin'), deleteQuiz);
router.put('/quizzes/:id/publish', verifyToken, authorize('admin'), publishQuiz);
router.put('/quizzes/:id/close', verifyToken, authorize('admin'), closeQuiz);

// Category management
router.get('/categories', verifyToken, authorize('admin'), getAllCategories);
router.post('/categories', verifyToken, authorize('admin'), createCategory);
router.put('/categories/:id', verifyToken, authorize('admin'), updateCategory);
router.delete('/categories/:id', verifyToken, authorize('admin'), deleteCategory);

export default router;
