import React, { useState, useEffect } from 'react';
import { BarChart3, Users, BookOpen, TrendingUp } from 'lucide-react';
import api from '../../utils/api';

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
      const response = await api.get('/teacher/stats');
      setStats(response.data.data || stats);
      setError(null);
    } catch (err) {
      setError('Failed to fetch teacher statistics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Teacher Dashboard</h1>
        <p className="text-gray-600">Welcome back! Here's your teaching overview.</p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-semibold">Total Students</p>
              <p className="text-3xl font-bold mt-2">{stats.totalStudents}</p>
            </div>
            <Users className="w-12 h-12 text-blue-500 opacity-80" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-semibold">Total Quizzes</p>
              <p className="text-3xl font-bold mt-2">{stats.totalQuizzes}</p>
            </div>
            <BookOpen className="w-12 h-12 text-green-500 opacity-80" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-semibold">Total Classes</p>
              <p className="text-3xl font-bold mt-2">{stats.totalClasses}</p>
            </div>
            <BarChart3 className="w-12 h-12 text-purple-500 opacity-80" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-semibold">Average Score</p>
              <p className="text-3xl font-bold mt-2">{stats.averageScore.toFixed(1)}%</p>
            </div>
            <TrendingUp className="w-12 h-12 text-orange-500 opacity-80" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4">Recent Classes</h2>
          <p className="text-gray-500">No classes yet</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4">Recent Quizzes</h2>
          <p className="text-gray-500">No quizzes yet</p>
        </div>
      </div>
    </div>
  );
}
