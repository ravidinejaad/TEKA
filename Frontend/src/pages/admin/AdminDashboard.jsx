import React, { useEffect, useState } from 'react';
import {
  Users,
  BookOpen,
  FolderTree,
  Activity,
} from 'lucide-react';
import { adminAPI } from '../../utils/api';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [analyticsRes, dashboardRes] = await Promise.all([
        adminAPI.getAnalytics(),
        adminAPI.getDashboard()
      ]);
      setAnalytics(analyticsRes.data);
      setDashboard(dashboardRes.data);
      setError(null);
    } catch (err) {
      setError(err.message || 'Gagal mengambil data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Memuat data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <p className="text-red-700">Error: {error}</p>
        <button 
          onClick={fetchData}
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const stats = [
    {
      title: 'Total Pengguna',
      value: analytics?.users?.total || 0,
      subtitle: `${analytics?.users?.active || 0} aktif`,
      icon: Users,
      bg: 'bg-purple-50',
      textColor: 'text-purple-700',
    },
    {
      title: 'Total Kuis',
      value: analytics?.quizzes?.total || 0,
      subtitle: `${analytics?.quizzes?.published || 0} published`,
      icon: BookOpen,
      bg: 'bg-blue-50',
      textColor: 'text-blue-700',
    },
    {
      title: 'Total Soal',
      value: analytics?.questions?.total || 0,
      subtitle: 'Semua soal',
      icon: FolderTree,
      bg: 'bg-green-50',
      textColor: 'text-green-700',
    },
    {
      title: 'Rata-rata Skor',
      value: `${analytics?.attempts?.average_score || 0}%`,
      subtitle: `${analytics?.attempts?.total || 0} attempts`,
      icon: Activity,
      bg: 'bg-orange-50',
      textColor: 'text-orange-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Admin</h1>
        <p className="text-gray-600 mt-1">
          Selamat datang kembali! Berikut ringkasan sistem Anda.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg ${stat.bg}`}>
                  <Icon className={`w-6 h-6 ${stat.textColor}`} />
                </div>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-1">
                {stat.value}
              </h3>
              <p className="text-sm text-gray-600">{stat.title}</p>
              <p className="text-xs text-gray-500 mt-1">{stat.subtitle}</p>
            </div>
          );
        })}
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Users */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-900">
              Pengguna Terbaru
            </h2>
          </div>

          <div className="space-y-4">
            {dashboard?.recent_users && dashboard.recent_users.length > 0 ? (
              dashboard.recent_users.map((user, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center text-purple-700 font-bold flex-shrink-0">
                    {user.nama?.charAt(0) || 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 truncate">
                      {user.nama || 'Unknown'}
                    </p>
                    <p className="text-sm text-gray-600 truncate">{user.email}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span
                      className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${
                        user.role === 'teacher'
                          ? 'bg-blue-100 text-blue-700'
                          : user.role === 'admin'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {user.role}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-gray-500 py-4">Belum ada pengguna</p>
            )}
          </div>
        </div>

        {/* Recent Quizzes */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-900">
              Kuis Terbaru
            </h2>
          </div>

          <div className="space-y-4">
            {dashboard?.recent_quizzes && dashboard.recent_quizzes.length > 0 ? (
              dashboard.recent_quizzes.map((quiz, index) => (
                <div key={index} className="p-3 rounded-lg hover:bg-gray-50 transition-colors border border-gray-100">
                  <p className="font-semibold text-gray-900">{quiz.judul}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${
                      quiz.status === 'published' ? 'bg-green-100 text-green-700' :
                      quiz.status === 'draft' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {quiz.status}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(quiz.created_at).toLocaleDateString('id-ID')}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-gray-500 py-4">Belum ada kuis</p>
            )}
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-bold text-gray-900 mb-4">Ringkasan Statistik</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <p className="text-2xl font-bold text-purple-700">{analytics?.users?.admins || 0}</p>
            <p className="text-sm text-gray-600">Admin</p>
          </div>
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <p className="text-2xl font-bold text-blue-700">{analytics?.users?.teachers || 0}</p>
            <p className="text-sm text-gray-600">Teacher</p>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <p className="text-2xl font-bold text-green-700">{analytics?.users?.students || 0}</p>
            <p className="text-sm text-gray-600">Student</p>
          </div>
          <div className="text-center p-4 bg-orange-50 rounded-lg">
            <p className="text-2xl font-bold text-orange-700">{analytics?.classes?.total || 0}</p>
            <p className="text-sm text-gray-600">Total Kelas</p>
          </div>
        </div>
      </div>
    </div>
  );
}
