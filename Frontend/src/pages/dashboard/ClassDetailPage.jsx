import React, { useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useApi } from '../../hooks/useApi';
import { quizAPI, classAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import Skeleton from '../../components/ui/Skeleton';
import { 
  ArrowLeft, 
  BookOpen, 
  Clock, 
  FileQuestion, 
  Users,
  Calendar,
  Lock,
  Unlock,
  PlayCircle,
  CheckCircle2
} from 'lucide-react';
import { toast } from '../../components/ui/Toast';

export default function ClassDetailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const classId = searchParams.get('classId');

  // Get class details
  const { data: classData, loading: loadingClass } = useApi(
    () => classAPI.getById(classId),
    [classId]
  );

  // Get quizzes in this class
  const { data: quizzesData, loading: loadingQuizzes } = useApi(
    () => quizAPI.getByClass(classId),
    [classId]
  );

  const classInfo = classData?.class || classData?.data || classData;
  const quizzes = Array.isArray(quizzesData) 
    ? quizzesData 
    : Array.isArray(quizzesData?.quizzes)
      ? quizzesData.quizzes
      : Array.isArray(quizzesData?.data)
        ? quizzesData.data
        : [];

  const handleStartQuiz = async (quiz) => {
    if (quiz.status !== 'published') {
      toast.error('Kuis belum dipublikasikan');
      return;
    }

    // Check if quiz requires code
    if (quiz.memerlukan_kode && quiz.kode_akses) {
      const code = prompt('Masukkan kode akses kuis:');
      if (!code) return;
      
      if (code.toUpperCase() !== quiz.kode_akses.toUpperCase()) {
        toast.error('Kode akses salah!');
        return;
      }
    }

    // Navigate to quiz detail
    navigate(`/quizzes/${quiz.id_kuis}`);
  };

  const getStatusBadge = (quiz) => {
    if (quiz.status === 'closed') {
      return { variant: 'danger', label: 'Ditutup', icon: Lock };
    }
    if (quiz.status === 'draft') {
      return { variant: 'secondary', label: 'Draft', icon: Lock };
    }
    
    // Check time
    const now = new Date();
    const start = quiz.waktu_mulai ? new Date(quiz.waktu_mulai) : null;
    const end = quiz.waktu_selesai ? new Date(quiz.waktu_selesai) : null;

    if (start && now < start) {
      return { variant: 'warning', label: 'Belum Dimulai', icon: Clock };
    }
    if (end && now > end) {
      return { variant: 'danger', label: 'Sudah Berakhir', icon: Lock };
    }

    return { variant: 'success', label: 'Tersedia', icon: Unlock };
  };

  const isQuizAvailable = (quiz) => {
    if (quiz.status !== 'published') return false;

    const now = new Date();
    const start = quiz.waktu_mulai ? new Date(quiz.waktu_mulai) : null;
    const end = quiz.waktu_selesai ? new Date(quiz.waktu_selesai) : null;

    if (start && now < start) return false;
    if (end && now > end) return false;

    return true;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loadingClass || loadingQuizzes) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton variant="rect" className="h-32 rounded-xl" />
        <div className="grid gap-4">
          <Skeleton variant="rect" count={3} className="h-40 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!classInfo) {
    return (
      <div className="text-center py-20">
        <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-slate-900 mb-2">Kelas Tidak Ditemukan</h3>
        <p className="text-sm text-slate-500 mb-6">Kelas yang Anda cari tidak tersedia.</p>
        <Button variant="primary" onClick={() => navigate('/dashboard/classes')}>
          Kembali ke Daftar Kelas
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back Button */}
      <Button
        variant="outline"
        size="sm"
        icon={ArrowLeft}
        onClick={() => navigate('/dashboard/classes')}
      >
        Kembali ke Daftar Kelas
      </Button>

      {/* Class Header */}
      <div className="bg-gradient-to-br from-purple-600 to-purple-700 rounded-2xl p-8 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-3">
              <span className="font-mono text-sm font-bold bg-white/20 px-3 py-1.5 rounded-lg">
                {classInfo.kode_kelas}
              </span>
              <Badge variant="light" size="sm">
                {classInfo.nama_kategori || 'Umum'}
              </Badge>
            </div>
            <h1 className="text-3xl font-extrabold mb-2">{classInfo.nama_kelas}</h1>
            <p className="text-purple-100 text-sm max-w-2xl">
              {classInfo.deskripsi || 'Tidak ada deskripsi'}
            </p>
          </div>

          <div className="flex items-center gap-6 text-sm">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              <div>
                <div className="font-bold">{classInfo.total_members || classInfo.jumlah_anggota || '0'}</div>
                <div className="text-purple-200 text-xs">Siswa</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              <div>
                <div className="font-bold">{quizzes.length}</div>
                <div className="text-purple-200 text-xs">Kuis</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quizzes Section */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900">Daftar Kuis Tersedia</h2>
          <span className="text-sm text-slate-500">{quizzes.length} kuis</span>
        </div>

        {quizzes.length > 0 ? (
          <div className="grid gap-4">
            {quizzes.map((quiz) => {
              const status = getStatusBadge(quiz);
              const available = isQuizAvailable(quiz);
              const StatusIcon = status.icon;

              return (
                <Card
                  key={quiz.id_kuis}
                  className="p-6 hover:shadow-lg transition-shadow"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Quiz Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant={status.variant} size="sm">
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {status.label}
                        </Badge>
                        {quiz.memerlukan_kode && (
                          <Badge variant="warning" size="sm">
                            <Lock className="w-3 h-3 mr-1" />
                            Kode Akses
                          </Badge>
                        )}
                        {quiz.has_attempted && (
                          <Badge variant="success" size="sm">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Sudah Dikerjakan
                          </Badge>
                        )}
                      </div>

                      <h3 className="font-bold text-lg text-slate-900 mb-1">
                        {quiz.judul}
                      </h3>
                      
                      <p className="text-sm text-slate-600 mb-3 line-clamp-2">
                        {quiz.deskripsi || 'Tidak ada deskripsi'}
                      </p>

                      {/* Quiz Stats */}
                      <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4" />
                          <span>{quiz.durasi_menit || 0} menit</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <FileQuestion className="w-4 h-4" />
                          <span>{quiz.total_soal || quiz.questionCount || 0} soal</span>
                        </div>
                        {quiz.waktu_mulai && (
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-4 h-4" />
                            <span>Mulai: {formatDate(quiz.waktu_mulai)}</span>
                          </div>
                        )}
                        {quiz.waktu_selesai && (
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-4 h-4" />
                            <span>Selesai: {formatDate(quiz.waktu_selesai)}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Button */}
                    <div>
                      <Button
                        variant={available ? 'primary' : 'outline'}
                        size="md"
                        icon={PlayCircle}
                        onClick={() => handleStartQuiz(quiz)}
                        disabled={!available}
                      >
                        {available ? 'Mulai Kuis' : status.label}
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
            <FileQuestion className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              Belum Ada Kuis
            </h3>
            <p className="text-sm text-slate-500">
              Guru belum membuat kuis untuk kelas ini.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
