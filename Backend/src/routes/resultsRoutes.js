import express from 'express';
import {
  getQuizResults,
  getQuizAnalytics,
  getClassLeaderboard,
  getUserQuizHistory,
  getUserStatistics,
  exportQuizResults,
  exportClassLeaderboard,
  getUserProgress,
  getAttemptForGrading,
  gradeAttempt
} from '../controllers/resultsController.js';
import { verifyToken, authorize } from '../middleware/auth.js';
import { quizIdValidation, classIdValidation, paginationValidation } from '../middleware/validation.js';

const router = express.Router();

// Quiz results (teacher)
router.get('/quizzes/:quizId', verifyToken, authorize('teacher'), quizIdValidation, paginationValidation, getQuizResults);

// Quiz analytics (teacher)
router.get('/quizzes/:quizId/analytics', verifyToken, authorize('teacher'), quizIdValidation, getQuizAnalytics);

// Teacher review & manual grading for student attempt (essay)
router.get('/attempts/:attemptId', verifyToken, authorize('teacher', 'admin'), getAttemptForGrading);
router.put('/attempts/:attemptId/grade', verifyToken, authorize('teacher', 'admin'), gradeAttempt);

// Export routes (teacher)
router.get('/quizzes/:quizId/export', verifyToken, authorize('teacher'), quizIdValidation, exportQuizResults);
router.get('/leaderboard/classes/:classId/export', verifyToken, authorize('teacher'), classIdValidation, exportClassLeaderboard);

// Leaderboard
router.get('/leaderboard/classes/:classId', verifyToken, classIdValidation, paginationValidation, getClassLeaderboard);

// User history and stats
router.get('/user/history', verifyToken, authorize('student'), paginationValidation, getUserQuizHistory);
router.get('/user/statistics', verifyToken, authorize('student'), getUserStatistics);
router.get('/user/progress', verifyToken, authorize('student'), getUserProgress);

export default router;
