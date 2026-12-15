import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useQuiz } from '../../context/QuizContext';
import { quizAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Loader from '../../components/ui/Loader';
import Modal from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';
import { 
  Clock, Calendar, FileQuestion, AlertCircle, 
  Play, ChevronLeft, Lock, CheckCircle 
} from 'lucide-react';

export default function QuizDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { startQuiz } = useQuiz();
  
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [showAccessCodeModal, setShowAccessCodeModal] = useState(false);
  const [accessCode, setAccessCode] = useState('');
  const [userAttempts, setUserAttempts] = useState([]);
  const [hasCompletedAttempt, setHasCompletedAttempt] = useState(false);
  const [ongoingAttempt, setOngoingAttempt] = useState(null);

  useEffect(() => {
    fetchQuizDetail();
  }, [id]);

  const fetchQuizDetail = async () => {
    try {
      setLoading(true);
      const response = await quizAPI.getById(id);
      const quizData = response?.data || response;
      setQuiz(quizData);
      
      // Check if user has completed attempts
      if (user) {
        try {
          const attemptsResponse = await quizAPI.getUserAttempts(id);
          const attempts = attemptsResponse?.data || [];
          setUserAttempts(attempts);
          
          // Check if there's any completed attempt (submitted or graded) or active ongoing attempt
          const ongoing = attempts.find((a) => a.status === 'ongoing') || null;
          const completed = attempts.some(a => a.status === 'submitted' || a.status === 'graded');
          setOngoingAttempt(ongoing);
          setHasCompletedAttempt(completed);
        } catch (err) {
          // Silently fail - attempts check is optional
          console.error('Failed to check attempts:', err);
        }
      }
    } catch (error) {
      toast.error('Gagal memuat detail kuis');
      navigate('/quizzes');
    } finally {
      setLoading(false);
    }
  };

  const handleStartQuiz = async () => {
    try {
      setStarting(true);
      
      const quizId = parseInt(id);
      
      // Check if access code is required (not needed when resuming an ongoing attempt)
      if (quiz.memerlukan_kode && !ongoingAttempt) {
        if (!accessCode) {
          setShowAccessCodeModal(true);
          setStarting(false);
          return;
        }
      }

      // Use QuizContext's startQuiz (resumes ongoing attempt or starts new)
      const attemptData = await startQuiz(quizId, ongoingAttempt ? null : accessCode);
      const attemptId = attemptData?.id_percobaan;
      
      if (attemptId) {
        setShowAccessCodeModal(false);
        toast.success(attemptData.resumed ? 'Melanjutkan pengerjaan kuis!' : 'Kuis dimulai! Semangat!');
        navigate(`/quiz/play/${attemptId}`);
      } else {
        throw new Error('Gagal mendapatkan ID percobaan');
      }
    } catch (error) {
      const errorData = error.data?.data || error.response?.data?.data;
      if (errorData?.expired_attempt_id) {
        toast.error(error.message || 'Waktu ujian Anda sebelumnya telah habis.');
        navigate(`/quiz/result/${errorData.expired_attempt_id}`);
        return;
      }

      const errorMessage = error.response?.data?.message || error.message || 'Gagal memulai kuis';
      toast.error(errorMessage);
      
      if ((error.status === 403 || error.response?.status === 403) && quiz.memerlukan_kode) {
        setAccessCode('');
        setShowAccessCodeModal(true);
      }
    } finally {
      setStarting(false);
    }
  };

  const handleAccessCodeSubmit = () => {
    // Don't close modal here - let handleStartQuiz handle it
    // This way if code is wrong, modal stays open
    handleStartQuiz();
  };

  if (loading) {
    return <div className="flex items-center justify-center py-12"><Loader text="Memuat detail kuis..." /></div>;
  }

  if (!quiz) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <AlertCircle className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Kuis Tidak Ditemukan</h2>
        <p className="text-slate-600 mb-6">Kuis yang Anda cari tidak tersedia.</p>
        <Button onClick={() => navigate('/quizzes')}>Kembali ke Katalog</Button>
      </div>
    );
  }

  const isAvailable = quiz.status === 'published';
  const now = new Date();
  const startTime = new Date(quiz.waktu_mulai);
  const endTime = new Date(quiz.waktu_selesai);
  const hasStarted = now >= startTime;
  const hasEnded = now > endTime;

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Button
        variant="ghost"
        size="sm"
        icon={ChevronLeft}
        onClick={() => navigate('/quizzes')}
        className="mb-6"
      >
        Kembali ke Katalog
      </Button>

      {/* Quiz Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-br from-purple-600 to-blue-600 p-8 text-white">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h1 className="text-3xl font-bold mb-2">{quiz.judul}</h1>
                <p className="text-purple-100 text-sm">{quiz.nama_kelas || 'Kelas'}</p>
              </div>
              <Badge variant={isAvailable ? 'success' : 'secondary'}>
                {quiz.status === 'published' ? 'Tersedia' : quiz.status === 'draft' ? 'Draft' : 'Ditutup'}
              </Badge>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                <div className="flex items-center gap-2 text-sm text-purple-100 mb-1">
                  <Clock className="w-4 h-4" />
                  <span>Durasi</span>
                </div>
                <div className="text-2xl font-bold">{quiz.durasi_menit} min</div>
              </div>

              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                <div className="flex items-center gap-2 text-sm text-purple-100 mb-1">
                  <FileQuestion className="w-4 h-4" />
                  <span>Soal</span>
                </div>
                <div className="text-2xl font-bold">
                  {quiz.questions?.length > 0 ? quiz.questions.length : '—'}
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                <div className="flex items-center gap-2 text-sm text-purple-100 mb-1">
                  <Calendar className="w-4 h-4" />
                  <span>Mulai</span>
                </div>
                <div className="text-sm font-semibold">
                  {new Date(quiz.waktu_mulai).toLocaleDateString('id-ID')}
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                <div className="flex items-center gap-2 text-sm text-purple-100 mb-1">
                  <Calendar className="w-4 h-4" />
                  <span>Berakhir</span>
                </div>
                <div className="text-sm font-semibold">
                  {new Date(quiz.waktu_selesai).toLocaleDateString('id-ID')}
                </div>
              </div>
            </div>
          </div>

          <div className="p-6">
            {quiz.deskripsi && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-slate-700 mb-2">Deskripsi</h3>
                <p className="text-slate-600">{quiz.deskripsi}</p>
              </div>
            )}

            {/* Quiz Info Badges */}
            <div className="space-y-3 mb-6">
                {Boolean(quiz.memerlukan_kode) && (
                  <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <Lock className="w-5 h-5 text-amber-600 mt-0.5" />
                    <div>
                      <div className="font-semibold text-amber-900 text-sm">Memerlukan Kode Akses</div>
                      <div className="text-sm text-amber-700">Anda perlu memasukkan kode akses untuk memulai kuis ini</div>
                    </div>
                  </div>
                )}

                {!quiz.bisa_coba_ulang && hasCompletedAttempt && (
                  <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
                    <div>
                      <div className="font-semibold text-red-900 text-sm">Tidak Dapat Diulang</div>
                      <div className="text-sm text-red-700">Anda sudah menyelesaikan kuis ini dan tidak bisa mengulang</div>
                    </div>
                  </div>
                )}

                {Boolean(quiz.bisa_coba_ulang) && (
                  <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div>
                      <div className="font-semibold text-blue-900 text-sm">Dapat Diulang</div>
                      <div className="text-sm text-blue-700">Anda dapat mengerjakan kuis ini lebih dari satu kali</div>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-slate-600 mt-0.5" />
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">Aturan Keluar / Pindah Tab</div>
                    <div className="text-sm text-slate-600">
                      {quiz.batas_keluar === null
                        ? 'Pengajar mengizinkan keluar/pindah tab tanpa batas pelanggaran.'
                        : Number(quiz.batas_keluar ?? 3) === 0
                        ? 'Tidak diizinkan keluar/pindah tab selama ujian (keluar 1 kali nilai langsung 0).'
                        : `Maksimal kesempatan keluar adalah ${quiz.batas_keluar ?? 3} kali. Jika melebihi batas, ujian otomatis disubmit dengan nilai 0.`}
                    </div>
                  </div>
                </div>
              </div>

            {/* Action Button */}
            <div className="flex flex-col sm:flex-row gap-3">
              {!isAvailable ? (
                <div className="flex-1 p-4 bg-slate-100 border border-slate-200 rounded-lg text-center">
                  <p className="text-sm text-slate-600">
                    Kuis ini {quiz.status === 'draft' ? 'belum dipublikasikan' : 'sudah ditutup'}
                  </p>
                </div>
              ) : !hasStarted ? (
                <div className="flex-1 p-4 bg-amber-50 border border-amber-200 rounded-lg text-center">
                  <p className="text-sm text-amber-700">
                    Kuis akan dimulai pada {new Date(quiz.waktu_mulai).toLocaleString('id-ID')}
                  </p>
                </div>
              ) : hasEnded ? (
                <div className="flex-1 p-4 bg-slate-100 border border-slate-200 rounded-lg text-center">
                  <p className="text-sm text-slate-600">
                    Kuis sudah berakhir pada {new Date(quiz.waktu_selesai).toLocaleString('id-ID')}
                  </p>
                </div>
              ) : ongoingAttempt ? (
                <div className="flex-1 space-y-3">
                  <div className="p-3.5 bg-purple-50 border border-purple-200 rounded-xl text-xs sm:text-sm text-purple-800">
                    Anda masih memiliki sesi pengerjaan yang berjalan. Jawaban sebelumnya tersimpan dan waktu ujian tetap berjalan.
                  </div>
                  <Button
                    variant="primary"
                    size="lg"
                    icon={Play}
                    onClick={handleStartQuiz}
                    disabled={starting}
                    className="w-full"
                  >
                    {starting ? 'Memuat...' : 'Lanjutkan Kuis'}
                  </Button>
                </div>
              ) : !quiz.bisa_coba_ulang && hasCompletedAttempt ? (
                <div className="flex-1 p-4 bg-red-50 border border-red-200 rounded-lg text-center">
                  <p className="text-sm text-red-700 font-semibold">
                    Anda sudah menyelesaikan kuis ini dan tidak bisa mengulang
                  </p>
                </div>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  icon={Play}
                  onClick={handleStartQuiz}
                  disabled={starting}
                  className="flex-1"
                >
                  {starting ? 'Memulai...' : 'Mulai Kuis'}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Access Code Modal */}
        <Modal
          isOpen={showAccessCodeModal}
          onClose={() => {
            setShowAccessCodeModal(false);
            setAccessCode('');
          }}
          title="Masukkan Kode Akses"
        >
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Kuis ini memerlukan kode akses. Silakan masukkan kode yang diberikan oleh guru Anda.
            </p>
            <input
              type="text"
              placeholder="Kode Akses"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && accessCode) {
                  handleAccessCodeSubmit();
                }
              }}
              autoFocus
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent uppercase text-center text-lg font-semibold tracking-wider"
              maxLength={10}
            />
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowAccessCodeModal(false);
                  setAccessCode('');
                }}
                className="flex-1"
              >
                Batal
              </Button>
              <Button
                variant="primary"
                onClick={handleAccessCodeSubmit}
                disabled={!accessCode || starting}
                className="flex-1"
              >
                {starting ? 'Memvalidasi...' : 'Lanjutkan'}
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    );
  }
