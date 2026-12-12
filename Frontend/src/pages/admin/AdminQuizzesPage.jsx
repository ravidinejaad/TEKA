import React, { useState } from 'react';
import { BookOpen, Search, Plus, Edit2, Trash2, CheckCircle, Lock } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { adminAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export default function AdminQuizzesPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    id_kelas: '',
    judul: '',
    deskripsi: '',
    durasi_menit: 30,
    waktu_mulai: '',
    waktu_selesai: '',
    status: 'draft',
    bisa_coba_ulang: false,
    tampilkan_jawaban: false,
    tampilkan_pembahasan: false,
  });

  const { data: quizzesData, loading, refetch } = useApi(
    () => adminAPI.getAllQuizzes({ search, status: statusFilter !== 'all' ? statusFilter : undefined }),
    [search, statusFilter]
  );

  const { data: classesData } = useApi(() => adminAPI.getAllClasses({ limit: 100 }), []);

  const quizzes = quizzesData?.data?.quizzes || quizzesData?.quizzes || [];
  const classes = classesData?.data?.classes || classesData?.classes || [];

  const getStatusBadge = (status) => {
    const badges = {
      draft: { variant: 'secondary', label: 'Draft' },
      published: { variant: 'success', label: 'Published' },
      closed: { variant: 'danger', label: 'Closed' },
    };
    return badges[status] || badges.draft;
  };

  const toLocalDateInput = (val) => {
    if (!val) return '';
    const d = new Date(val);
    if (isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const handleOpenCreate = () => {
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    setEditingQuiz(null);
    setFormData({
      id_kelas: classes[0]?.id || '',
      judul: '',
      deskripsi: '',
      durasi_menit: 30,
      waktu_mulai: toLocalDateInput(now),
      waktu_selesai: toLocalDateInput(nextWeek),
      status: 'draft',
      bisa_coba_ulang: false,
      tampilkan_jawaban: false,
      tampilkan_pembahasan: false,
    });
    setShowFormModal(true);
  };

  const handleOpenEdit = (quiz) => {
    setEditingQuiz(quiz);
    setFormData({
      id_kelas: quiz.classId || '',
      judul: quiz.title || '',
      deskripsi: quiz.description || '',
      durasi_menit: quiz.durasi_menit || 30,
      waktu_mulai: toLocalDateInput(quiz.waktu_mulai),
      waktu_selesai: toLocalDateInput(quiz.waktu_selesai),
      status: quiz.status || 'draft',
      bisa_coba_ulang: Boolean(quiz.bisa_coba_ulang),
      tampilkan_jawaban: Boolean(quiz.tampilkan_jawaban),
      tampilkan_pembahasan: Boolean(quiz.tampilkan_pembahasan),
    });
    setShowFormModal(true);
  };

  const handleSaveQuiz = async (e) => {
    e.preventDefault();
    if (!formData.judul.trim() || !formData.id_kelas) {
      toast.error('Judul dan kelas wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        id_kelas: parseInt(formData.id_kelas, 10),
        durasi_menit: parseInt(formData.durasi_menit, 10) || 30,
      };
      if (editingQuiz) {
        await adminAPI.updateQuiz(editingQuiz.id, payload);
        toast.success('Kuis berhasil diupdate');
      } else {
        await adminAPI.createQuiz(payload);
        toast.success('Kuis berhasil dibuat');
      }
      setShowFormModal(false);
      refetch();
    } catch (err) {
      toast.error(err.data?.message || err.message || 'Gagal menyimpan kuis');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQuiz = async (quiz) => {
    if (!window.confirm(`Yakin ingin menghapus kuis "${quiz.title}"?`)) return;
    try {
      await adminAPI.deleteQuiz(quiz.id);
      toast.success('Kuis berhasil dihapus');
      refetch();
    } catch (err) {
      toast.error(err.data?.message || err.message || 'Gagal menghapus kuis');
    }
  };

  const handlePublish = async (quiz) => {
    try {
      await adminAPI.publishQuiz(quiz.id);
      toast.success('Kuis dipublikasikan');
      refetch();
    } catch (err) {
      toast.error(err.data?.message || err.message || 'Gagal mempublikasikan kuis');
    }
  };

  const handleClose = async (quiz) => {
    try {
      await adminAPI.closeQuiz(quiz.id);
      toast.success('Kuis ditutup');
      refetch();
    } catch (err) {
      toast.error(err.data?.message || err.message || 'Gagal menutup kuis');
    }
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
            Pengelolaan Kuis
          </h1>
          <p className="text-sm text-slate-500 mt-1">Kelola semua kuis dari semua kelas dan pengajar</p>
        </div>
        <Button variant="primary" size="md" icon={Plus} onClick={handleOpenCreate}>
          Tambah Kuis
        </Button>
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
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-700 uppercase">Aksi</th>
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
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {quiz.status === 'draft' && (
                            <Button
                              variant="outline"
                              size="sm"
                              icon={CheckCircle}
                              onClick={() => handlePublish(quiz)}
                              title="Publish kuis"
                            />
                          )}
                          {quiz.status === 'published' && (
                            <Button
                              variant="outline"
                              size="sm"
                              icon={Lock}
                              onClick={() => handleClose(quiz)}
                              title="Tutup kuis"
                            />
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            icon={Edit2}
                            onClick={() => handleOpenEdit(quiz)}
                            title="Edit kuis"
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            icon={Trash2}
                            onClick={() => handleDeleteQuiz(quiz)}
                            className="text-red-600 hover:bg-red-50"
                            title="Hapus kuis"
                          />
                        </div>
                      </td>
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
          <p className="text-sm text-slate-500 mb-4">Kuis akan muncul di sini setelah dibuat</p>
          <Button variant="primary" size="md" icon={Plus} onClick={handleOpenCreate}>
            Tambah Kuis
          </Button>
        </div>
      )}

      {/* Create/Edit Quiz Modal */}
      <Modal
        isOpen={showFormModal}
        onClose={() => setShowFormModal(false)}
        title={editingQuiz ? 'Edit Kuis' : 'Tambah Kuis Baru'}
        size="lg"
      >
        <form onSubmit={handleSaveQuiz} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Judul Kuis *</label>
            <input
              type="text"
              required
              value={formData.judul}
              onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Kelas *</label>
              <select
                required
                value={formData.id_kelas}
                onChange={(e) => setFormData({ ...formData, id_kelas: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="">-- Pilih Kelas --</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.teacherName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Deskripsi</label>
            <textarea
              rows={2}
              value={formData.deskripsi}
              onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Durasi (menit)</label>
              <input
                type="number"
                min={1}
                value={formData.durasi_menit}
                onChange={(e) => setFormData({ ...formData, durasi_menit: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Waktu Mulai</label>
              <input
                type="datetime-local"
                value={formData.waktu_mulai}
                onChange={(e) => setFormData({ ...formData, waktu_mulai: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Waktu Selesai</label>
              <input
                type="datetime-local"
                value={formData.waktu_selesai}
                onChange={(e) => setFormData({ ...formData, waktu_selesai: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={formData.bisa_coba_ulang}
                onChange={(e) => setFormData({ ...formData, bisa_coba_ulang: e.target.checked })}
              />
              <span>Siswa bisa mengulang kuis</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={formData.tampilkan_jawaban}
                onChange={(e) => setFormData({ ...formData, tampilkan_jawaban: e.target.checked })}
              />
              <span>Tampilkan kunci jawaban setelah selesai</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={formData.tampilkan_pembahasan}
                onChange={(e) => setFormData({ ...formData, tampilkan_pembahasan: e.target.checked })}
              />
              <span>Tampilkan pembahasan</span>
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowFormModal(false)} className="flex-1">
              Batal
            </Button>
            <Button type="submit" variant="primary" isLoading={submitting} className="flex-1">
              {editingQuiz ? 'Simpan Perubahan' : 'Buat Kuis'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
