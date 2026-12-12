import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { teacherAPI } from '../../utils/api';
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
  EyeOff,
  Copy,
  CheckCircle,
  BarChart3
} from 'lucide-react';
import { toast } from '../../components/ui/Toast';

export default function TeacherClassDetailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const classId = searchParams.get('classId');

  const [classData, setClassData] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateQuizModal, setShowCreateQuizModal] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [copied, setCopied] = useState(false);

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
                  {classData.jumlah_anggota || 0}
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
                        variant={quiz.status === 'published' ? 'success' : 'warning'}
                      >
                        {quiz.status === 'published' ? 'Aktif' : 'Draft'}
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
                  <div className="flex flex-wrap gap-2">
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
              ⚠️ Jangan bagikan kode ini secara publik
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}
