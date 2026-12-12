import React, { useState, useEffect } from 'react';
import { BarChart3, Users, BookOpen, TrendingUp, Clock, AlertCircle, CheckCircle, Award } from 'lucide-react';
import { teacherAPI, resultAPI } from '../../utils/api';
import { toast } from '../../components/ui/Toast';

export default function TeacherDashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalQuizzes: 0,
    totalClasses: 0,
    averageScore: 0,
  });
  
  const [recentActivity, setRecentActivity] = useState([]);
  const [quizStats, setQuizStats] = useState([]);
  const [studentAverages, setStudentAverages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch teacher stats
      const statsResponse = await teacherAPI.getStats();
      setStats(statsResponse.data || statsResponse);
      
      // Fetch recent activity (quiz history)
      try {
        const historyResponse = await resultAPI.getUserHistory({ limit: 5 });
        const activities = (historyResponse.data?.data || historyResponse.data || []).map(item => ({
          id: item.id_percobaan || Math.random(),
          title: item.judul_kuis || 'Kuis Tanpa Judul',
          studentName: item.nama_siswa || 'Siswa',
          score: item.skor || 0,
          timestamp: item.waktu_kirim || item.created_at || new Date().toISOString(),
          status: item.skor >= 70 ? 'passed' : 'pending'
        }));
        setRecentActivity(activities);
      } catch (err) {
        console.log('Activity fetch optional');
      }
      
      // Fetch quiz statistics
      try {
        const quizzesResponse = await teacherAPI.getQuizzes();
        const quizzes = (quizzesResponse.data?.quizzes || quizzesResponse.quizzes || []).map(quiz => ({
          id: quiz.id_kuis,
          title: quiz.judul,
          class: quiz.nama_kelas,
          totalAttempts: quiz.total_attempts || 0,
          averageScore: quiz.average_score || 0,
          status: quiz.status
        }));
        setQuizStats(quizzes.slice(0, 5)); // Top 5 quizzes
      } catch (err) {
        console.log('Quiz stats fetch optional');
      }
      
    } catch (err) {
      setError(err.message || 'Gagal mengambil data');
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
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
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
      });
    } catch (e) {
      return 'Waktu tidak valid';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Memuat dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">Dashboard Pengajar</h1>
        <p className="text-slate-600 mt-2">Selamat datang! Berikut ringkasan aktivitas dan statistik Anda</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-lg border border-red-200 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Siswa */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-lg bg-blue-50">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded">+5%</span>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 mb-1">{stats.totalStudents || 0}</h3>
          <p className="text-sm text-slate-600">Total Siswa Terdaftar</p>
        </div>

        {/* Total Kuis */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-lg bg-green-50">
              <BookOpen className="w-6 h-6 text-green-600" />
            </div>
            <span className="text-xs font-semibold text-green-600 bg-green-50 px-2.5 py-1 rounded">+2</span>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 mb-1">{stats.totalQuizzes || 0}</h3>
          <p className="text-sm text-slate-600">Total Kuis Dibuat</p>
        </div>

        {/* Total Kelas */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-lg bg-purple-50">
              <BarChart3 className="w-6 h-6 text-purple-600" />
            </div>
            <span className="text-xs font-semibold text-purple-600 bg-purple-50 px-2.5 py-1 rounded">Aktif</span>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 mb-1">{stats.totalClasses || 0}</h3>
          <p className="text-sm text-slate-600">Total Kelas Aktif</p>
        </div>

        {/* Rata-rata Nilai */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-lg bg-orange-50">
              <Award className="w-6 h-6 text-orange-600" />
            </div>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded ${
              (stats.averageScore || 0) >= 70 
                ? 'bg-green-50 text-green-600' 
                : 'bg-yellow-50 text-yellow-600'
            }`}>
              {(stats.averageScore || 0) >= 70 ? '↑ Baik' : '→ Cukup'}
            </span>
          </div>
          <h3 className="text-3xl font-bold text-slate-900 mb-1">{Math.round(stats.averageScore || 0)}%</h3>
          <p className="text-sm text-slate-600">Rata-rata Nilai Siswa</p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Aktivitas Terbaru */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-purple-600" />
              Aktivitas Terbaru
            </h2>
          </div>
          
          {recentActivity.length > 0 ? (
            <div className="space-y-4">
              {recentActivity.map((activity) => (
                <div 
                  key={activity.id}
                  className="p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        {activity.status === 'passed' ? (
                          <CheckCircle className="w-4 h-4 text-green-500" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-yellow-500" />
                        )}
                        <p className="font-semibold text-slate-900">{activity.title}</p>
                      </div>
                      <p className="text-sm text-slate-600">
                        {activity.studentName} • {formatDate(activity.timestamp)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-lg font-bold ${
                        activity.score >= 70 ? 'text-green-600' : activity.score >= 50 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {activity.score}%
                      </p>
                      <p className="text-xs text-slate-500">Nilai</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">
              <Clock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p>Belum ada aktivitas terbaru</p>
            </div>
          )}
        </div>

        {/* Statistik Kuis */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-green-600" />
              Top Kuis
            </h2>
          </div>
          
          {quizStats.length > 0 ? (
            <div className="space-y-4">
              {quizStats.map((quiz, idx) => (
                <div 
                  key={quiz.id}
                  className="p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1">
                      <p className="font-semibold text-slate-900 text-sm truncate">{quiz.title}</p>
                      <p className="text-xs text-slate-500">{quiz.class}</p>
                    </div>
                    <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded">
                      #{idx + 1}
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Percobaan: {quiz.totalAttempts || 0}</span>
                      <span className={`font-semibold ${
                        quiz.averageScore >= 70 ? 'text-green-600' : 'text-yellow-600'
                      }`}>
                        {Math.round(quiz.averageScore || 0)}%
                      </span>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="w-full bg-slate-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full transition-all ${
                          quiz.averageScore >= 70 ? 'bg-green-500' : 'bg-yellow-500'
                        }`}
                        style={{ width: `${Math.min(quiz.averageScore || 0, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">
              <BarChart3 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p>Belum ada data kuis</p>
            </div>
          )}
        </div>
      </div>

      {/* Average Score by Student Section */}
      {studentAverages.length > 0 && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            Rata-rata Nilai Siswa
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {studentAverages.slice(0, 8).map((student) => (
              <div 
                key={student.id}
                className="p-4 border border-slate-200 rounded-lg text-center hover:shadow-md transition-shadow"
              >
                <p className="font-semibold text-slate-900 text-sm mb-2 truncate">{student.name}</p>
                <p className={`text-2xl font-bold ${
                  student.average >= 70 ? 'text-green-600' : 'text-yellow-600'
                }`}>
                  {Math.round(student.average)}%
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
