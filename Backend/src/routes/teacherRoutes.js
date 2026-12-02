import express from 'express';
import multer from 'multer';
import { verifyToken, authorize } from '../middleware/auth.js';
import {
  getTeacherStats,
  getTeacherClasses,
  getTeacherQuizzes,
  createClass,
  deleteClass,
  createQuiz,
  deleteQuiz,
  importQuestions,
  downloadTemplate,
} from '../controllers/teacherController.js';

const router = express.Router();

// Setup multer for file upload (memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel', // .xls
      'text/csv', // .csv
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format file harus .xlsx, .xls, atau .csv'));
    }
  },
});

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

// Question import & template
router.get('/questions/template', downloadTemplate);
router.post('/questions/import', upload.single('file'), importQuestions);

export default router;
