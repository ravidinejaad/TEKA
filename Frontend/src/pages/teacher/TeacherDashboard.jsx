import React, { useState, useEffect } from 'react';
import { BarChart3, Users, BookOpen, TrendingUp } from 'lucide-react';
import { teacherAPI } from '../../utils/api';

export default function TeacherDashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalQuizzes: 0,
    totalClasses: 0,
    averageScore: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTeacherStats();
  }, []);

  const fetchTeacherStats = async () => {
    try {
      setLoading(true);
      const response = await teacherAPI.getStats();
      setStats(response.data || stats);
      setError(null);
    } catch (err) {
      setError(err.message || 'Gagal mengambil statistik');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard Pengajar</h1>
        <p className="text-slate-600 mt-2">Selamat datang! Berikut ringkasan aktivitas Anda</p>
      </div>

      {error && (
        <div className="p-4 bg-red-100 text-red-700 rounded-lg border border-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow border border-slate-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-lg bg-blue-50">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mb-1">{stats.totalStudents}</h3>
          <p className="text-sm text-slate-600">Total Siswa</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border border-slate-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-lg bg-green-50">
              <BookOpen className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mb-1">{stats.totalQuizzes}</h3>
          <p className="text-sm text-slate-600">Total Kuis</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border border-slate-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-lg bg-purple-50">
              <BarChart3 className="w-6 h-6 text-purple-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mb-1">{stats.totalClasses}</h3>
          <p className="text-sm text-slate-600">Total Kelas</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border border-slate-200 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-lg bg-orange-50">
              <TrendingUp className="w-6 h-6 text-orange-600" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-slate-900 mb-1">{Math.round(stats.averageScore || 0)}%</h3>
          <p className="text-sm text-slate-600">Nilai Rata-rata</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Aktivitas Terbaru</h2>
          <div className="space-y-4">
            <div className="text-center py-8 text-slate-500">
              <p>Belum ada aktivitas</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border border-slate-200">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Statistik Kuis</h2>
          <div className="space-y-4">
            <div className="text-center py-8 text-slate-500">
              <p>Data statistik kuis akan ditampilkan di sini</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
