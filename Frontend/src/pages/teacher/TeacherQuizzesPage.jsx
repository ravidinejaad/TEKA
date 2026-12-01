import React, { useState, useEffect } from 'react';
import { BookOpen, Plus, Trash2, Edit2, Search, Eye } from 'lucide-react';
import { teacherAPI } from '../../utils/api';
import Button from '../../components/ui/Button';

export default function TeacherQuizzesPage() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newQuiz, setNewQuiz] = useState({ judul: '', deskripsi: '', id_kelas: '' });

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    try {
      setLoading(true);
      const response = await teacherAPI.getQuizzes({ search: searchTerm });
      setQuizzes(response.data || []);
      setError(null);
    } catch (err) {
      setError(err.message || 'Gagal mengambil kuis');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddQuiz = async (e) => {
    e.preventDefault();
    if (!newQuiz.judul.trim()) return;

    try {
      setSubmitting(true);
      const response = await teacherAPI.createQuiz(newQuiz);
      setQuizzes([...quizzes, response.data]);
      setNewQuiz({ judul: '', deskripsi: '', id_kelas: '' });
      setShowForm(false);
      setError(null);
    } catch (err) {
      setError('Gagal menambahkan kuis');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (quizId) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus kuis ini?')) {
      try {
        await teacherAPI.deleteQuiz(quizId);
        setQuizzes(quizzes.filter(q => q.id !== quizId && q.id_kuis !== quizId));
      } catch (err) {
        setError('Gagal menghapus kuis');
      }
    }
  };

  const filteredQuizzes = quizzes.filter(quiz =>
    (quiz.judul || quiz.title || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2 text-slate-900">
            <BookOpen className="w-8 h-8" />
            Kuis Saya
          </h1>
          <p className="text-slate-600 mt-2">Kelola semua kuis yang Anda buat</p>
        </div>
        <Button
          variant="primary"
          size="md"
          icon={Plus}
          onClick={() => setShowForm(!showForm)}
        >
          Buat Kuis
        </Button>
      </div>

      {error && (
        <div className="p-4 bg-red-100 text-red-700 rounded-lg border border-red-300">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleAddQuiz} className="p-6 bg-slate-50 rounded-lg border border-slate-200 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-2">Judul Kuis</label>
            <input
              type="text"
              placeholder="Contoh: Ulangan Harian Biologi"
              value={newQuiz.judul}
              onChange={(e) => setNewQuiz({ ...newQuiz, judul: e.target.value })}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-2">Deskripsi (Opsional)</label>
            <textarea
              placeholder="Deskripsi kuis..."
              value={newQuiz.deskripsi}
              onChange={(e) => setNewQuiz({ ...newQuiz, deskripsi: e.target.value })}
              className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
              rows="3"
            />
          </div>
          <div className="flex gap-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={submitting}
            >
              {submitting ? 'Menyimpan...' : 'Buat Kuis'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setShowForm(false)}
            >
              Batal
            </Button>
          </div>
        </form>
      )}

      <div className="mb-6 flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Cari kuis..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow border border-slate-200 overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-semibold text-slate-700">Judul</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-slate-700">Soal</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-slate-700">Status</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-slate-700">Dibuat</th>
              <th className="px-6 py-3 text-left text-sm font-semibold text-slate-700">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredQuizzes.length > 0 ? (
              filteredQuizzes.map((quiz) => (
                <tr key={quiz.id_kuis || quiz.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium text-slate-900">{quiz.judul || quiz.title}</td>
                  <td className="px-6 py-4 text-sm text-slate-600">{quiz.questionCount || 0}</td>
                  <td className="px-6 py-4 text-sm">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                      quiz.status === 'published' ? 'bg-green-100 text-green-700' :
                      quiz.status === 'draft' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-slate-100 text-slate-700'
                    }`}>
                      {quiz.status || 'draft'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {new Date(quiz.createdAt || quiz.created_at).toLocaleDateString('id-ID')}
                  </td>
                  <td className="px-6 py-4 text-sm flex gap-2">
                    <button className="p-2 hover:bg-slate-100 rounded-lg transition text-slate-600" title="Lihat">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button className="p-2 hover:bg-slate-100 rounded-lg transition text-slate-600" title="Edit">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(quiz.id_kuis || quiz.id)}
                      className="p-2 hover:bg-red-100 rounded-lg transition text-red-600"
                      title="Hapus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="px-6 py-8 text-center text-slate-500">
                  Tidak ada kuis ditemukan
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
