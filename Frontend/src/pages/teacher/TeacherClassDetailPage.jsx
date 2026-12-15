import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { teacherAPI, quizAPI } from '../../utils/api';
import { useClassMembersMonitor } from '../../hooks/useClassMembersMonitor';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Users, 
  BookOpen, 
  Clock,
  Calendar,
  Eye,
  Copy,
  CheckCircle,
  BarChart3,
  RefreshCw,
  UserCheck
} from 'lucide-react';
import { toast } from '../../components/ui/Toast';

export default function TeacherClassDetailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const classId = searchParams.get('classId');

  const [classData, setClassData] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleNewMembers = useCallback((added) => {
    if (added.length === 1) {
      toast.success(`${added[0].nama || 'Siswa baru'} masuk ke kelas!`);
    } else if (added.length > 1) {
      toast.success(`${added.length} siswa baru masuk ke kelas!`);
    }
  }, []);

  const {
    members,
    totalMembers,
    loading: loadingMembers,
    refreshing: refreshingMembers,
    lastCheckedAt,
    isNewMember,
    refresh: refreshMembers,
  } = useClassMembersMonitor(classId, {
    intervalMs: 5000,
    enabled: Boolean(classId),
    onNewMembers: handleNewMembers,
  });

  useEffect(() => {
    if (classId) {
      fetchClassDetail();
    }
  }, [classId]);

  const fetchClassDetail = async () => {
    try {
      setLoading(true);
      const response = await teacherAPI.getClasses();
      const classes = response?.data?.classes || response?.classes || [];
      const foundClass = classes.find(c => String(c.id_kelas) === String(classId));
      
      if (foundClass) {
        setClassData(foundClass);
        setQuizzes(foundClass.quizzes || []);
      }
    } catch (error) {
      console.error('Error fetching class:', error);
      toast.error('Gagal memuat data kelas');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(classData.kode_kelas);
    setCopied(true);
    toast.success('Kode kelas berhasil disalin!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCreateQuiz = () => {
    // Navigate ke halaman create quiz dengan classId
    navigate(`/teacher/quiz/create?classId=${classId}`);
  };

  const handleEditQuiz = (quizId) => {
    navigate(`/teacher/quiz/edit/${quizId}`);
  };

  const handleDeleteQuiz = async (quizId) => {
    if (!window.confirm('Yakin ingin menghapus kuis ini?')) return;
    
    try {
      await teacherAPI.deleteQuiz(quizId);
      toast.success('Kuis berhasil dihapus');
      fetchClassDetail();
    } catch (error) {
      console.error('Delete quiz error:', error);
      toast.error(error.message || 'Gagal menghapus kuis');
    }
  };

  const handleChangeQuizStatus = async (quizId, newStatus) => {
    try {
      await quizAPI.updateStatus(quizId, newStatus);
      toast.success(`Status kuis diubah menjadi ${newStatus}`);
      fetchClassDetail();
    } catch (error) {
      toast.error(error.message || 'Gagal mengubah status kuis');
    }
  };

  const handleManageStudents = () => {
    navigate(`/teacher/class/${classId}/students`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Memuat data kelas...</p>
        </div>
      </div>
    );
  }

  if (!classData) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-600">Kelas tidak ditemukan</p>
        <Button onClick={() => navigate('/teacher/classes')} className="mt-4">
          Kembali ke Daftar Kelas
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Kelas */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">
              {classData.nama_kelas}
            </h1>
            <p className="text-slate-600">{classData.deskripsi || 'Tidak ada deskripsi'}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowCodeModal(true)}
            icon={Eye}
          >
            Lihat Kode Kelas
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          <div className="bg-purple-50 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <Users className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-purple-900">
                  {totalMembers || classData.jumlah_anggota || 0}
                </p>
                <p className="text-sm text-purple-700">Siswa</p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-900">
                  {quizzes.length}
                </p>
                <p className="text-sm text-blue-700">Kuis</p>
              </div>
            </div>
          </div>

          <div className="bg-green-50 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-green-900">
                  {quizzes.filter(q => q.status === 'published').length}
                </p>
                <p className="text-sm text-green-700">Aktif</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <Button
            variant="primary"
            size="md"
            onClick={handleCreateQuiz}
            icon={Plus}
          >
            Buat Kuis Baru
          </Button>
          <Button
            variant="outline"
            size="md"
            onClick={handleManageStudents}
            icon={Users}
          >
            Kelola Siswa
          </Button>
        </div>
      </div>

      {/* Deteksi Siswa Masuk di Kelas */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-purple-600" />
                <span>Siswa Masuk di Kelas ({totalMembers || members.length})</span>
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Pemantauan Aktif
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Otomatis mendeteksi siswa yang bergabung menggunakan kode kelas.
              {lastCheckedAt && (
                <> Terakhir dicek: {lastCheckedAt.toLocaleTimeString('id-ID')}</>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={refreshMembers}
              disabled={refreshingMembers}
              icon={RefreshCw}
            >
              {refreshingMembers ? 'Menyegarkan...' : 'Segarkan'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleManageStudents}
              icon={Users}
            >
              Kelola Siswa
            </Button>
          </div>
        </div>

        {loadingMembers ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Memuat daftar siswa...
          </div>
        ) : members.length === 0 ? (
          <div className="text-center py-10 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-700 font-semibold mb-1">Belum ada siswa yang masuk</p>
            <p className="text-xs text-slate-500">
              Bagikan kode kelas <strong className="text-purple-700">{classData.kode_kelas}</strong>. Siswa yang bergabung akan terdeteksi otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {members.map((member) => {
              const joinedDate = member.tanggal_gabung || member.tanggal_bergabung;
              const isNew = isNewMember(member);
              return (
                <div
                  key={member.id_anggota || member.id_user}
                  className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 transition-all ${
                    isNew
                      ? 'bg-emerald-50/70 border-emerald-300 ring-2 ring-emerald-200'
                      : 'bg-slate-50/70 border-slate-200 hover:border-purple-200'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-sm shrink-0">
                      {(member.nama || '?')[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-sm text-slate-900 truncate">
                          {member.nama || 'Siswa'}
                        </p>
                        {isNew && (
                          <Badge variant="success" size="sm">
                            Baru Masuk
                          </Badge>
                        )}
                      </div>
                      {member.email && (
                        <p className="text-xs text-slate-500 truncate">{member.email}</p>
                      )}
                      {joinedDate && (
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Masuk: {new Date(joinedDate).toLocaleString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Daftar Kuis */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900 mb-4">
          Daftar Kuis di Kelas Ini
        </h2>

        {quizzes.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
            <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600 mb-2">Belum ada kuis di kelas ini</p>
            <p className="text-sm text-slate-500 mb-4">
              Buat kuis pertama untuk mulai memberikan tugas kepada siswa
            </p>
            <Button
              variant="primary"
              size="md"
              onClick={handleCreateQuiz}
              icon={Plus}
            >
              Buat Kuis Pertama
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {quizzes.map((quiz) => (
              <div
                key={quiz.id_kuis}
                className="border border-slate-200 rounded-xl p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-bold text-slate-900">
                        {quiz.judul}
                      </h3>
                      <Badge
                        variant={
                          quiz.status === 'published'
                            ? 'success'
                            : quiz.status === 'closed'
                            ? 'danger'
                            : 'warning'
                        }
                      >
                        {quiz.status === 'published'
                          ? 'Published'
                          : quiz.status === 'closed'
                          ? 'Closed'
                          : 'Draft'}
                      </Badge>
                      {Boolean(quiz.memerlukan_kode) && (
                        <Badge variant="info">Pakai Kode</Badge>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 mb-3">
                      {quiz.deskripsi || 'Tidak ada deskripsi'}
                    </p>
                    <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                      <div className="flex items-center gap-1">
                        <BookOpen className="w-4 h-4" />
                        <span>{quiz.jumlah_soal || 0} Soal</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        <span>{quiz.durasi_menit} Menit</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        <span>
                          {new Date(quiz.waktu_mulai).toLocaleDateString('id-ID')} - {' '}
                          {new Date(quiz.waktu_selesai).toLocaleDateString('id-ID')}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Ubah status kuis"
                      value={quiz.status || 'draft'}
                      onChange={(e) => handleChangeQuizStatus(quiz.id_kuis, e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white text-slate-700 focus:ring-2 focus:ring-purple-500 cursor-pointer"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="closed">Closed</option>
                    </select>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate(`/teacher/quiz/${quiz.id_kuis}/results`)}
                      icon={BarChart3}
                    >
                      Lihat Nilai
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditQuiz(quiz.id_kuis)}
                      icon={Edit}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteQuiz(quiz.id_kuis)}
                      icon={Trash2}
                      className="text-red-600 hover:bg-red-50 border-red-200"
                    >
                      Hapus
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Kode Kelas */}
      {showCodeModal && (
        <Modal
          isOpen={showCodeModal}
          onClose={() => setShowCodeModal(false)}
          title="Kode Kelas"
        >
          <div className="text-center py-6">
            <p className="text-slate-600 mb-4">
              Bagikan kode ini kepada siswa untuk bergabung ke kelas:
            </p>
            <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-6 mb-4">
              <p className="text-4xl font-bold text-purple-600 tracking-widest">
                {classData.kode_kelas}
              </p>
            </div>
            <Button
              variant="primary"
              size="md"
              onClick={handleCopyCode}
              icon={copied ? CheckCircle : Copy}
              className="w-full"
            >
              {copied ? 'Tersalin!' : 'Salin Kode'}
            </Button>
            <p className="text-xs text-slate-500 mt-4">
               Jangan bagikan kode ini secara publik
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}
