import express from 'express';
import { verifyToken, authorize } from '../middleware/auth.js';
import {
  getTeacherStats,
  getTeacherClasses,
  getTeacherQuizzes,
  createClass,
  deleteClass,
  createQuiz,
  deleteQuiz,
} from '../controllers/teacherController.js';

const router = express.Router();

// All teacher routes require authentication and teacher role
router.use(verifyToken);
router.use(authorize('teacher', 'admin'));

// Teacher statistics
router.get('/stats', getTeacherStats);

// Teacher classes management
router.get('/classes', getTeacherClasses);
router.post('/classes', createClass);
router.delete('/classes/:id', deleteClass);

// Teacher quizzes management
router.get('/quizzes', getTeacherQuizzes);
router.post('/quizzes', createQuiz);
router.delete('/quizzes/:id', deleteQuiz);

export default router;
