import React, { useState } from 'react';
import { BookOpen, Search, Eye, Trash2 } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { adminAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { toast } from '../../components/ui/Toast';

export default function AdminQuizzesPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: quizzesData, loading, refetch } = useApi(
    () => adminAPI.getAllQuizzes({ search, status: statusFilter !== 'all' ? statusFilter : undefined }),
    [search, statusFilter]
  );

  const quizzes = quizzesData?.data?.quizzes || quizzesData?.quizzes || [];

  const getStatusBadge = (status) => {
    const badges = {
      draft: { variant: 'secondary', label: 'Draft' },
      published: { variant: 'success', label: 'Published' },
      closed: { variant: 'danger', label: 'Closed' },
    };
    return badges[status] || badges.draft;
  };

  if (loading) {
    return <div className="p-8 text-center">Memuat kuis...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-purple-600" />
            Semua Kuis
          </h1>
          <p className="text-sm text-slate-500 mt-1">Lihat semua kuis dari semua pengajar</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kuis, kelas, atau pengajar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="sm:w-48 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">Semua Status</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </div>

      {/* Quizzes List */}
      {quizzes.length > 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Judul</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Kelas</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Pengajar</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Soal</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Percobaan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {quizzes.map((quiz) => {
                  const statusBadge = getStatusBadge(quiz.status);
                  return (
                    <tr key={quiz.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">{quiz.title}</div>
                        <div className="text-xs text-slate-500">⏱️ {quiz.durasi_menit} menit</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">{quiz.className}</td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-slate-900">{quiz.teacherName}</div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={statusBadge.variant} size="sm">{statusBadge.label}</Badge>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">{quiz.questionCount || 0}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{quiz.attemptCount || 0}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
          <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">Belum Ada Kuis</h3>
          <p className="text-sm text-slate-500">Kuis akan muncul di sini setelah pengajar membuat kuis</p>
        </div>
      )}
    </div>
  );
}
