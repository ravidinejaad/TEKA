import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Users,
  BookOpen,
  Clock,
  AlertCircle,
  CheckCircle2,
  Award,
  GraduationCap,
  RefreshCw,
  UserPlus,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { teacherAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Skeleton from '../../components/ui/Skeleton';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalStudents: 0,
    totalQuizzes: 0,
    publishedQuizzes: 0,
    totalClasses: 0,
    totalAttempts: 0,
    averageScore: 0,
  });

  const [recentActivity, setRecentActivity] = useState([]);
  const [activityFilter, setActivityFilter] = useState('all');
  const [quizStats, setQuizStats] = useState([]);
  const [studentAverages, setStudentAverages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchAllData = useCallback(async ({ silent = false } = {}) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const [statsResponse, quizzesResponse] = await Promise.all([
        teacherAPI.getStats(),
        teacherAPI.getQuizzes().catch(() => null),
      ]);

      const statsData = statsResponse?.data || statsResponse || {};
      setStats({
        totalStudents: Number(statsData.totalStudents || 0),
        totalQuizzes: Number(statsData.totalQuizzes || 0),
        publishedQuizzes: Number(statsData.publishedQuizzes || 0),
        totalClasses: Number(statsData.totalClasses || 0),
        totalAttempts: Number(statsData.totalAttempts || 0),
        averageScore: Number(statsData.averageScore || 0),
      });

      setRecentActivity(
        Array.isArray(statsData.recentActivities) ? statsData.recentActivities : []
      );
      setStudentAverages(
        Array.isArray(statsData.studentAverages) ? statsData.studentAverages : []
      );

      if (quizzesResponse) {
        const rawQuizzes =
          quizzesResponse?.data?.quizzes || quizzesResponse?.quizzes || [];
        const mappedQuizzes = rawQuizzes.map((quiz) => ({
          id: quiz.id_kuis,
          title: quiz.judul,
          className: quiz.nama_kelas,
          totalAttempts: Number(quiz.total_attempts ?? quiz.attemptCount ?? 0),
          averageScore: Number(quiz.average_score ?? 0),
          status: quiz.status,
        }));
        mappedQuizzes.sort((a, b) => b.totalAttempts - a.totalAttempts);
        setQuizStats(mappedQuizzes.slice(0, 5));
      }
    } catch (err) {
      setError(err.message || 'Gagal mengambil data dashboard');
      console.error('TeacherDashboard error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const formatRelativeTime = (dateString) => {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      if (Number.isNaN(date.getTime())) return '-';
      const now = new Date();
      const diff = now - date;

      const minutes = Math.floor(diff / 60000);
      const hours = Math.floor(diff / 3600000);
      const days = Math.floor(diff / 86400000);

      if (minutes < 1) return 'Baru saja';
      if (minutes < 60) return `${minutes} menit lalu`;
      if (hours < 24) return `${hours} jam lalu`;
      if (days < 7) return `${days} hari lalu`;

      return date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
      });
    } catch {
      return '-';
    }
  };

  const filteredActivities = recentActivity.filter((item) => {
    if (activityFilter === 'all') return true;
    return item.type === activityFilter;
  });

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton variant="rect" className="h-36 rounded-3xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton variant="rect" count={4} className="h-28 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton variant="rect" className="lg:col-span-2 h-72 rounded-2xl" />
          <Skeleton variant="rect" className="h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-700 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-semibold text-purple-100">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Panel Pengajar</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Halo, {user?.nama || 'Pengajar'}!
          </h1>
          <p className="text-purple-100 text-xs sm:text-sm leading-relaxed">
            Pantau perkembangan siswa, kelola kelas, dan evaluasi hasil kuis dalam satu tempat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            size="md"
            variant="white"
            icon={GraduationCap}
            onClick={() => navigate('/teacher/classes')}
            className="whitespace-nowrap"
          >
            Kelola Kelas
          </Button>
          <Button
            size="md"
            variant="white-outline"
            icon={BookOpen}
            onClick={() => navigate('/teacher/quizzes')}
            className="whitespace-nowrap"
          >
            Daftar Kuis
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-700 rounded-2xl border border-rose-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchAllData()}
          >
            Coba Lagi
          </Button>
        </div>
      )}

      {/* Quick Navigation Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          {
            label: 'Kelas Saya',
            desc: 'Atur kelas & siswa',
            icon: GraduationCap,
            to: '/teacher/classes',
            tone: 'bg-purple-50 text-purple-600',
          },
          {
            label: 'Daftar Kuis',
            desc: 'Edit & lihat nilai',
            icon: BookOpen,
            to: '/teacher/quizzes',
            tone: 'bg-emerald-50 text-emerald-600',
          },
        ].map((action) => {
          const ActionIcon = action.icon;
          return (
            <button
              key={action.to}
              type="button"
              onClick={() => navigate(action.to)}
              className="bg-white rounded-2xl border border-slate-200/80 p-3.5 text-left hover:border-purple-300 hover:shadow-md transition-all flex items-center gap-3 group cursor-pointer"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${action.tone}`}>
                <ActionIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-bold text-slate-900 truncate group-hover:text-purple-700 transition-colors">
                  {action.label}
                </p>
                <p className="text-[11px] text-slate-500 truncate">{action.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => navigate('/teacher/classes')}
          className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <Badge variant="info" size="sm">Siswa</Badge>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {stats.totalStudents}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Total Siswa Terdaftar</p>
        </div>

        <div
          onClick={() => navigate('/teacher/quizzes')}
          className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80 hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-emerald-600" />
            </div>
            <Badge variant="success" size="sm">
              {stats.publishedQuizzes} Aktif
            </Badge>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {stats.totalQuizzes}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Total Kuis Dibuat</p>
        </div>

        <div
          onClick={() => navigate('/teacher/classes')}
          className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80 hover:border-purple-300 hover:shadow-md transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-purple-600" />
            </div>
            <Badge variant="primary" size="sm">Kelas</Badge>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {stats.totalClasses}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Total Kelas Dikelola</p>
        </div>

        <div
          onClick={() => navigate('/teacher/quizzes')}
          className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/80 hover:border-amber-300 hover:shadow-md transition-all cursor-pointer"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <Award className="w-5 h-5 text-amber-600" />
            </div>
            <Badge variant="warning" size="sm">
              {stats.totalAttempts} Percobaan
            </Badge>
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {Math.round(stats.averageScore || 0)}%
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">Rata-rata Nilai Siswa</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Aktivitas Terbaru */}
        <div className="lg:col-span-2 bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200/80 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-purple-600" />
              <span>Aktivitas Terbaru</span>
            </h2>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                {[
                  { key: 'all', label: 'Semua' },
                  { key: 'quiz', label: 'Kuis' },
                  { key: 'join', label: 'Siswa Masuk' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActivityFilter(tab.key)}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                      activityFilter === tab.key
                        ? 'bg-white text-purple-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                icon={RefreshCw}
                onClick={() => fetchAllData({ silent: true })}
                disabled={refreshing}
              >
                {refreshing ? 'Menyegarkan' : 'Segarkan'}
              </Button>
            </div>
          </div>

          {filteredActivities.length > 0 ? (
            <div className="space-y-3">
              {filteredActivities.map((activity) => {
                const isQuiz = activity.type === 'quiz';
                const targetRoute = isQuiz
                  ? `/teacher/quiz/${activity.quizId}/results`
                  : `/teacher/class-detail?classId=${activity.classId}`;

                return (
                  <div
                    key={activity.id}
                    onClick={() => navigate(targetRoute)}
                    className="p-3.5 sm:p-4 border border-slate-200/80 rounded-xl hover:border-purple-300 hover:bg-purple-50/30 transition-all cursor-pointer flex items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          isQuiz
                            ? activity.status === 'passed'
                              ? 'bg-emerald-50 text-emerald-600'
                              : 'bg-amber-50 text-amber-600'
                            : 'bg-blue-50 text-blue-600'
                        }`}
                      >
                        {isQuiz ? (
                          activity.status === 'passed' ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <BookOpen className="w-4 h-4" />
                          )
                        ) : (
                          <UserPlus className="w-4 h-4" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-sm text-slate-900 truncate">
                            {activity.title}
                          </p>
                          {activity.className && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                              {activity.className}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          <span className="font-medium text-slate-700">
                            {activity.studentName || 'Siswa'}
                          </span>
                          {' • '}
                          {formatRelativeTime(activity.timestamp)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {isQuiz ? (
                        activity.score !== null && activity.score !== undefined ? (
                          <div>
                            <p
                              className={`text-base font-extrabold ${
                                activity.score >= 70
                                  ? 'text-emerald-600'
                                  : activity.score >= 50
                                  ? 'text-amber-600'
                                  : 'text-rose-600'
                              }`}
                            >
                              {Math.round(activity.score)}%
                            </p>
                            <p className="text-[10px] text-slate-400">Nilai</p>
                          </div>
                        ) : (
                          <Badge variant="warning" size="sm">Menunggu Nilai</Badge>
                        )
                      ) : (
                        <Badge variant="info" size="sm">Siswa Masuk</Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-slate-500 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
              <Clock className="w-10 h-10 text-slate-300 mb-2.5" />
              <p className="text-sm font-medium text-slate-600">
                Belum ada aktivitas terbaru
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Aktivitas pengerjaan kuis dan siswa masuk kelas akan muncul di sini.
              </p>
            </div>
          )}
        </div>

        {/* Top Kuis */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200/80 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600" />
              <span>Top Kuis</span>
            </h2>
            <button
              type="button"
              onClick={() => navigate('/teacher/quizzes')}
              className="text-xs font-bold text-purple-600 hover:text-purple-700 inline-flex items-center gap-1 cursor-pointer"
            >
              Semua <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {quizStats.length > 0 ? (
            <div className="space-y-3 flex-1">
              {quizStats.map((quiz, idx) => (
                <div
                  key={quiz.id}
                  onClick={() => navigate(`/teacher/quiz/${quiz.id}/results`)}
                  className="p-3.5 border border-slate-200/80 rounded-xl hover:border-purple-300 hover:bg-slate-50/80 transition-all cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900 text-sm truncate">
                        {quiz.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {quiz.className || '-'}
                      </p>
                    </div>
                    <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
                      #{idx + 1}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">
                        Percobaan: <strong className="text-slate-800">{quiz.totalAttempts}</strong>
                      </span>
                      <span
                        className={`font-bold ${
                          quiz.averageScore >= 70
                            ? 'text-emerald-600'
                            : quiz.averageScore >= 50
                            ? 'text-amber-600'
                            : 'text-slate-500'
                        }`}
                      >
                        {Math.round(quiz.averageScore || 0)}%
                      </span>
                    </div>

                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          quiz.averageScore >= 70
                            ? 'bg-emerald-500'
                            : quiz.averageScore >= 50
                            ? 'bg-amber-500'
                            : 'bg-purple-500'
                        }`}
                        style={{ width: `${Math.min(quiz.averageScore || 0, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-slate-500 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
              <BarChart3 className="w-10 h-10 text-slate-300 mb-2.5" />
              <p className="text-sm font-medium text-slate-600">Belum ada data kuis</p>
            </div>
          )}
        </div>
      </div>

      {/* Rata-rata Nilai Siswa */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200/80">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            <span>Performa Siswa Terbaik</span>
          </h2>
          <span className="text-xs text-slate-500">Berdasarkan rata-rata nilai kuis</span>
        </div>

        {studentAverages.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {studentAverages.slice(0, 8).map((student) => (
              <div
                key={student.id}
                className="p-4 border border-slate-200/80 rounded-xl bg-slate-50/60 hover:bg-white hover:border-purple-200 hover:shadow-sm transition-all flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-700 font-bold text-sm flex items-center justify-center shrink-0">
                  {(student.name || '?')[0].toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900 text-sm truncate">{student.name}</p>
                  <p className="text-xs text-slate-500">{student.totalAttempts} kuis dikerjakan</p>
                </div>
                <span
                  className={`text-sm font-extrabold px-2.5 py-1 rounded-lg shrink-0 ${
                    student.average >= 70
                      ? 'bg-emerald-50 text-emerald-700'
                      : student.average >= 50
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {Math.round(student.average)}%
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-slate-400 text-sm bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
            Belum ada siswa yang menyelesaikan kuis.
          </div>
        )}
      </div>
    </div>
  );
}
