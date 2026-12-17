import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from './components/ui/Toast';
import Loader from './components/ui/Loader';
import { useAuth } from './context/AuthContext';

// Context Providers
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { QuizProvider } from './context/QuizContext';

// Layout
import DashboardLayout from './components/layout/DashboardLayout';
import AdminLayout from './components/layout/AdminLayout';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';
import ResetPasswordPage from './pages/public/ResetPasswordPage';
import QuizPlayPage from './pages/public/QuizPlayPage';
import QuizResultPage from './pages/public/QuizResultPage';
import QuizzesPage from './pages/public/QuizzesPage';
import QuizDetailPage from './pages/public/QuizDetailPage';

// Student Dashboard Pages
import DashboardPage from './pages/dashboard/DashboardPage';
import ClassesPage from './pages/dashboard/ClassesPage';
import ClassDetailPage from './pages/dashboard/ClassDetailPage';
import HistoryPage from './pages/dashboard/HistoryPage';
import ProfilePage from './pages/dashboard/ProfilePage';

// Admin Pages (placeholder - will be created)
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminQuizzesPage from './pages/admin/AdminQuizzesPage';
import AdminClassesPage from './pages/admin/AdminClassesPage';

// Teacher Pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherClassesPage from './pages/teacher/TeacherClassesPage';
import TeacherClassDetailPage from './pages/teacher/TeacherClassDetailPage';
import CreateQuizPage from './pages/teacher/CreateQuizPage';
import EditQuizPage from './pages/teacher/EditQuizPage';
import ManageStudentsPage from './pages/teacher/ManageStudentsPage';
import TeacherQuizzesPage from './pages/teacher/TeacherQuizzesPage';
import TeacherQuestionsPage from './pages/teacher/TeacherQuestionsPage';
import TeacherQuizResultsPage from './pages/teacher/TeacherQuizResultsPage';

// Shared Pages
import NotificationsPage from './pages/NotificationsPage';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return <Loader fullScreen text="Memuat sesi akun..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    // Redirect based on actual role
    if (user?.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
    if (user?.role === 'teacher') return <Navigate to="/teacher/dashboard" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <QuizProvider>
          <ToastContainer />
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Notifications - Accessible for all authenticated users */}
            <Route
              path="/notifications"
              element={
                <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            {/* Quiz Play & Result (accessible after starting quiz) */}
            <Route
              path="/quiz/play/:attemptId"
              element={
                <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                  <QuizPlayPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/quiz/result/:attemptId"
              element={
                <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                  <QuizResultPage />
                </ProtectedRoute>
              }
            />

            {/* Student Dashboard Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="classes" element={<ClassesPage />} />
              <Route path="class-detail" element={<ClassDetailPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* Student Browse Quizzes - Use DashboardLayout */}
            <Route
              path="/quizzes"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<QuizzesPage />} />
              <Route path=":id" element={<QuizDetailPage />} />
            </Route>

            {/* Admin Dashboard Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="quizzes" element={<AdminQuizzesPage />} />
              <Route path="classes" element={<AdminClassesPage />} />
            </Route>

            {/* Teacher Dashboard Routes */}
            <Route
              path="/teacher"
              element={
                <ProtectedRoute allowedRoles={['teacher']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/teacher/dashboard" replace />} />
              <Route path="dashboard" element={<TeacherDashboard />} />
              <Route path="classes" element={<TeacherClassesPage />} />
              <Route path="quizzes" element={<TeacherQuizzesPage />} />
              <Route path="questions" element={<TeacherQuestionsPage />} />
              <Route path="class-detail" element={<TeacherClassDetailPage />} />
              <Route path="quiz/create" element={<CreateQuizPage />} />
              <Route path="quiz/edit/:id" element={<EditQuizPage />} />
              <Route path="quiz/:quizId/results" element={<TeacherQuizResultsPage />} />
              <Route path="class/:classId/students" element={<ManageStudentsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </QuizProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

