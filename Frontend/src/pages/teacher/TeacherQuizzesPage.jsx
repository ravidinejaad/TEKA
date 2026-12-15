import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Plus, Trash2, Edit2, Search, CheckCircle, XCircle, Lock, Unlock, BarChart3, Clock, FileText, Users } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { teacherAPI, quizAPI, classAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { toast } from '../../components/ui/Toast';

export default function TeacherQuizzesPage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    judul: '',
    deskripsi: '',
    id_kelas: '',
    durasi_menit: 60,
    waktu_mulai: '',
    waktu_selesai: '',
    bisa_coba_ulang: false,
    tampilkan_jawaban: false,
    tampilkan_pembahasan: false,
    memerlukan_kode: false,
    kode_akses: '',
    acak_soal: false,
    acak_opsi: false,
    batas_keluar: 3,
  });

  // FIX: Use teacherAPI instead of classAPI for getting teacher's quizzes
  const { data: quizzesData, loading, error, refetch } = useApi(
    () => teacherAPI.getQuizzes({ search: searchTerm }),
    [searchTerm]
  );

  // Get teacher's classes for dropdown
  const { data: classesData } = useApi(() => teacherAPI.getClasses(), []);

  // Parse data with multiple fallbacks
  const quizzes = Array.isArray(quizzesData)
    ? quizzesData
    : Array.isArray(quizzesData?.data?.quizzes)
      ? quizzesData.data.quizzes
      : Array.isArray(quizzesData?.quizzes)
        ? quizzesData.quizzes
        : Array.isArray(quizzesData?.data)
          ? quizzesData.data
          : [];

  const classes = Array.isArray(classesData)
    ? classesData
    : Array.isArray(classesData?.data?.classes)
      ? classesData.data.classes
      : Array.isArray(classesData?.classes)
        ? classesData.classes
        : Array.isArray(classesData?.data)
          ? classesData.data
          : [];

  const filteredQuizzes = quizzes.filter(quiz => {
    const title = quiz.judul || quiz.title || '';
    return title.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleOpenCreateModal = () => {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);

    setFormData({
      judul: '',
      deskripsi: '',
      id_kelas: classes[0]?.id_kelas || '',
      durasi_menit: 60,
      waktu_mulai: tomorrow.toISOString().slice(0, 16),
      waktu_selesai: nextWeek.toISOString().slice(0, 16),
      bisa_coba_ulang: false,
      tampilkan_jawaban: false,
      tampilkan_pembahasan: false,
      memerlukan_kode: false,
      kode_akses: '',
      acak_soal: false,
      acak_opsi: false,
      batas_keluar: 3,
    });
    setShowCreateModal(true);
  };

  const handleOpenEditModal = (quiz) => {
    setSelectedQuiz(quiz);
    setFormData({
      judul: quiz.judul || '',
      deskripsi: quiz.deskripsi || '',
      id_kelas: quiz.id_kelas || '',
      durasi_menit: quiz.durasi_menit || 60,
      waktu_mulai: quiz.waktu_mulai ? new Date(quiz.waktu_mulai).toISOString().slice(0, 16) : '',
      waktu_selesai: quiz.waktu_selesai ? new Date(quiz.waktu_selesai).toISOString().slice(0, 16) : '',
      bisa_coba_ulang: quiz.bisa_coba_ulang || false,
      tampilkan_jawaban: quiz.tampilkan_jawaban || false,
      tampilkan_pembahasan: quiz.tampilkan_pembahasan || false,
      memerlukan_kode: quiz.memerlukan_kode || false,
      kode_akses: quiz.kode_akses || '',
      acak_soal: quiz.acak_soal || false,
      acak_opsi: quiz.acak_opsi || false,
      batas_keluar:
        quiz.batas_keluar === null
          ? null
          : quiz.batas_keluar !== undefined
          ? Number(quiz.batas_keluar)
          : 3,
    });
    setShowEditModal(true);
  };

  const handleCreateQuiz = async (e) => {
    e.preventDefault();
    if (!formData.judul.trim()) {
      toast.error('Judul kuis wajib diisi');
      return;
    }
    if (!formData.id_kelas) {
      toast.error('Pilih kelas terlebih dahulu');
      return;
    }

    setSubmitting(true);
    try {
      // Use teacherAPI for creating quiz
      await teacherAPI.createQuiz(formData);
      toast.success('Kuis berhasil dibuat!');
      setShowCreateModal(false);
      refetch();
    } catch (error) {
      console.error('Create quiz error:', error);
      toast.error(error.message || 'Gagal membuat kuis');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateQuiz = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      console.log('Sending update with formData:', formData);
      await quizAPI.update(selectedQuiz.id || selectedQuiz.id_kuis, formData);
      toast.success('Kuis berhasil diupdate');
      setShowEditModal(false);
      setSelectedQuiz(null);
      refetch();
    } catch (error) {
      console.error('Update quiz error:', error);
      console.error('Error response:', error.response?.data);
      toast.error(error.response?.data?.message || error.message || 'Gagal mengupdate kuis');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQuiz = async (quiz) => {
    if (!window.confirm(`Yakin ingin menghapus kuis "${quiz.judul || quiz.title}"?`)) {
      return;
    }

    try {
      // Use teacherAPI for deleting quiz
      await teacherAPI.deleteQuiz(quiz.id || quiz.id_kuis);
      toast.success('Kuis berhasil dihapus');
      refetch();
    } catch (error) {
      console.error('Delete quiz error:', error);
      toast.error(error.message || 'Gagal menghapus kuis');
    }
  };

  const handleChangeQuizStatus = async (quiz, newStatus) => {
    try {
      await quizAPI.updateStatus(quiz.id || quiz.id_kuis, newStatus);
      const labels = { draft: 'Draft', published: 'Published', closed: 'Closed' };
      toast.success(`Status kuis diubah ke ${labels[newStatus] || newStatus}`);
      refetch();
    } catch (error) {
      toast.error(error.message || 'Gagal mengubah status kuis');
    }
  };

  if (loading) {
    return <div className="p-8 text-center">Memuat kuis...</div>;
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <div className="text-red-600 mb-4">Error: {error.message || 'Gagal memuat data kuis'}</div>
        <Button onClick={refetch}>Coba Lagi</Button>
      </div>
    );
  }

  const getStatusBadge = (status) => {
    const badges = {
      draft: { variant: 'secondary', label: 'Draft' },
      published: { variant: 'success', label: 'Published' },
      closed: { variant: 'danger', label: 'Closed' },
    };
    return badges[status] || badges.draft;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-purple-600" />
            Kuis Saya
          </h1>
          <p className="text-sm text-slate-500 mt-1">Kelola semua kuis yang Anda buat</p>
        </div>
        <Button variant="primary" size="md" icon={Plus} onClick={() => navigate('/teacher/quiz/create')}>
          Buat Kuis Baru
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          type="text"
          placeholder="Cari kuis..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
        />
      </div>

      {/* Quizzes List */}
      {filteredQuizzes.length > 0 ? (
        <div className="grid gap-4">
          {filteredQuizzes.map((quiz) => {
            const statusBadge = getStatusBadge(quiz.status);
            return (
              <div key={quiz.id_kuis} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant={statusBadge.variant} size="sm">{statusBadge.label}</Badge>
                      <span className="text-sm text-slate-500">{quiz.nama_kelas}</span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg mb-1">{quiz.judul}</h3>
                    <p className="text-sm text-slate-600 mb-3">{quiz.deskripsi || 'Tidak ada deskripsi'}</p>
                    
                    <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {quiz.durasi_menit} menit
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        {quiz.questionCount || 0} soal
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {quiz.attemptCount || 0} percobaan
                      </span>
                      {Boolean(quiz.memerlukan_kode) && (
                        <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                          <Lock className="w-3.5 h-3.5" />
                          Kode Akses
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 min-w-[140px]">
                    <select
                      aria-label="Ubah status kuis"
                      value={quiz.status || 'draft'}
                      onChange={(e) => handleChangeQuizStatus(quiz, e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white text-slate-700 focus:ring-2 focus:ring-purple-500 cursor-pointer"
                    >
                      <option value="draft">Status: Draft</option>
                      <option value="published">Status: Published</option>
                      <option value="closed">Status: Closed</option>
                    </select>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={BarChart3}
                      onClick={() => navigate(`/teacher/quiz/${quiz.id_kuis}/results`)}
                    >
                      Lihat Nilai
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={Edit2}
                      onClick={() => navigate(`/teacher/quiz/edit/${quiz.id_kuis}`)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={Trash2}
                      onClick={() => handleDeleteQuiz(quiz)}
                      className="text-red-600 hover:bg-red-50"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
          <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">Belum Ada Kuis</h3>
          <p className="text-sm text-slate-500 mb-6">Buat kuis pertama Anda untuk memulai</p>
          <Button variant="primary" size="md" icon={Plus} onClick={handleOpenCreateModal}>
            Buat Kuis
          </Button>
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showCreateModal || showEditModal}
        onClose={() => {
          setShowCreateModal(false);
          setShowEditModal(false);
          setSelectedQuiz(null);
        }}
        title={selectedQuiz ? 'Edit Kuis' : 'Buat Kuis Baru'}
        size="xl"
      >
        <form onSubmit={selectedQuiz ? handleUpdateQuiz : handleCreateQuiz} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Judul Kuis *</label>
              <input
                type="text"
                value={formData.judul}
                onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Deskripsi</label>
              <textarea
                value={formData.deskripsi}
                onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                rows={2}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Kelas *</label>
              <select
                value={formData.id_kelas}
                onChange={(e) => setFormData({ ...formData, id_kelas: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                required
              >
                <option value="">Pilih Kelas</option>
                {classes.map((cls) => (
                  <option key={cls.id_kelas} value={cls.id_kelas}>
                    {cls.nama_kelas}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Durasi (menit)</label>
              <input
                type="number"
                value={formData.durasi_menit}
                onChange={(e) => setFormData({ ...formData, durasi_menit: parseInt(e.target.value) })}
                min="1"
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Waktu Mulai</label>
              <input
                type="datetime-local"
                value={formData.waktu_mulai}
                onChange={(e) => setFormData({ ...formData, waktu_mulai: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Waktu Selesai</label>
              <input
                type="datetime-local"
                value={formData.waktu_selesai}
                onChange={(e) => setFormData({ ...formData, waktu_selesai: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          {/* Settings */}
          <div className="border-t pt-4">
            <h4 className="font-semibold text-slate-900 mb-3">Pengaturan Kuis</h4>
            <div className="space-y-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.bisa_coba_ulang}
                  onChange={(e) => setFormData({ ...formData, bisa_coba_ulang: e.target.checked })}
                  className="w-4 h-4 text-purple-600"
                />
                <span className="text-sm">Siswa bisa mengulang kuis</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.tampilkan_jawaban}
                  onChange={(e) => setFormData({ ...formData, tampilkan_jawaban: e.target.checked })}
                  className="w-4 h-4 text-purple-600"
                />
                <span className="text-sm">Tampilkan jawaban benar</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.tampilkan_pembahasan}
                  onChange={(e) => setFormData({ ...formData, tampilkan_pembahasan: e.target.checked })}
                  className="w-4 h-4 text-purple-600"
                />
                <span className="text-sm">Tampilkan pembahasan</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.acak_soal}
                  onChange={(e) => setFormData({ ...formData, acak_soal: e.target.checked })}
                  className="w-4 h-4 text-purple-600"
                />
                <span className="text-sm">Acak urutan soal</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.acak_opsi}
                  onChange={(e) => setFormData({ ...formData, acak_opsi: e.target.checked })}
                  className="w-4 h-4 text-purple-600"
                />
                <span className="text-sm">Acak opsi jawaban</span>
              </label>
            </div>
          </div>

          {/* Access Code */}
          <div className="border-t pt-4 space-y-4">
            <div>
              <label className="flex items-center gap-2 mb-3">
                <input
                  type="checkbox"
                  checked={formData.memerlukan_kode}
                  onChange={(e) => setFormData({ ...formData, memerlukan_kode: e.target.checked })}
                  className="w-4 h-4 text-purple-600"
                />
                <span className="text-sm font-semibold">Memerlukan Kode Akses</span>
              </label>
              {Boolean(formData.memerlukan_kode) && (
                <input
                  type="text"
                  value={formData.kode_akses}
                  onChange={(e) => setFormData({ ...formData, kode_akses: e.target.value.toUpperCase() })}
                  placeholder="Kode Akses (opsional, auto-generate jika kosong)"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 uppercase"
                  maxLength={10}
                />
              )}
            </div>

            <div className="border-t pt-4 space-y-2.5">
              <label className="block text-sm font-semibold text-slate-700">
                Kesempatan Keluar / Pindah Tab
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={formData.batas_keluar === null}
                  onChange={(e) =>
                    setFormData({ ...formData, batas_keluar: e.target.checked ? null : 3 })
                  }
                  className="w-4 h-4 text-purple-600"
                />
                <span>Bebas keluar / pindah tab (tanpa batas)</span>
              </label>
              {formData.batas_keluar !== null && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={formData.batas_keluar}
                    onChange={(e) => setFormData({ ...formData, batas_keluar: e.target.value })}
                    className="w-28 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 font-semibold"
                  />
                  <p className="text-xs text-slate-500">
                    Maksimal kesempatan keluar sebelum nilai otomatis menjadi 0 (0 = tidak boleh keluar sama sekali, 3 = boleh keluar 3x, ke-4 nilai 0).
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateModal(false);
                setShowEditModal(false);
              }}
              className="flex-1"
            >
              Batal
            </Button>
            <Button variant="primary" type="submit" disabled={submitting} className="flex-1">
              {submitting ? 'Menyimpan...' : selectedQuiz ? 'Update' : 'Buat Kuis'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
