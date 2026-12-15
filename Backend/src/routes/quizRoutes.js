import express from 'express';
import {
  createQuiz,
  getClassQuizzes,
  getQuizDetail,
  getQuizQuestions,
  getOpenQuizzes,
  updateQuiz,
  deleteQuiz,
  publishQuiz,
  closeQuiz,
  updateQuizStatus
} from '../controllers/quizController.js';
import { verifyToken, authorize } from '../middleware/auth.js';
import { quizValidation, quizUpdateValidation, idValidation, paginationValidation } from '../middleware/validation.js';

const router = express.Router();

// Protected routes
router.post('/', verifyToken, authorize('teacher'), quizValidation, createQuiz);
router.get('/open', verifyToken, paginationValidation, getOpenQuizzes);
router.get('/classes/:classId', verifyToken, paginationValidation, getClassQuizzes);
router.get('/:id', verifyToken, idValidation, getQuizDetail);
router.get('/:id/questions', verifyToken, idValidation, getQuizQuestions);
router.put('/:id', verifyToken, authorize('teacher'), idValidation, quizUpdateValidation, updateQuiz);
router.delete('/:id', verifyToken, authorize('teacher'), idValidation, deleteQuiz);
router.post('/:id/publish', verifyToken, authorize('teacher'), idValidation, publishQuiz);
router.post('/:id/close', verifyToken, authorize('teacher'), idValidation, closeQuiz);
router.patch('/:id/status', verifyToken, authorize('teacher', 'admin'), idValidation, updateQuizStatus);

export default router;
