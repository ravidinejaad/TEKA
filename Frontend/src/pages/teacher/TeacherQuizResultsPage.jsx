import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { resultAPI, quizAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';
import {
  ArrowLeft,
  Users,
  Trophy,
  TrendingUp,
  Award,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  BarChart3,
  ClipboardCheck,
  Clock,
  CheckCircle2,
} from 'lucide-react';

export default function TeacherQuizResultsPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [quiz, setQuiz] = useState(null);
  const [results, setResults] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [exporting, setExporting] = useState(false);

  const [gradingModalOpen, setGradingModalOpen] = useState(false);
  const [loadingAttempt, setLoadingAttempt] = useState(false);
  const [savingGrades, setSavingGrades] = useState(false);
  const [gradingDetail, setGradingDetail] = useState(null);
  const [gradeInputs, setGradeInputs] = useState({});

  useEffect(() => {
    if (quizId) {
      fetchAll();
    }
  }, [quizId]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [quizRes, resList, analyticsRes] = await Promise.all([
        quizAPI.getById(quizId),
        resultAPI.getQuizResults(quizId, { page: 1, limit: 100 }),
        resultAPI.getQuizAnalytics(quizId).catch(() => null),
      ]);

      setQuiz(quizRes?.data || quizRes);
      setResults(resList?.data?.results || resList?.results || []);
      setAnalytics(analyticsRes?.data || analyticsRes || null);
    } catch (err) {
      console.error('Failed to load quiz results:', err);
      toast.error(err.message || 'Gagal memuat nilai siswa');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (format) => {
    setExporting(true);
    try {
      const blob = await resultAPI.exportQuizResults(quizId, format);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `Hasil_Kuis_${quiz?.judul?.replace(/\s+/g, '_') || quizId}.${format}`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Berhasil export ke ${format.toUpperCase()}`);
    } catch (err) {
      toast.error(err.message || `Gagal export ${format.toUpperCase()}`);
    } finally {
      setExporting(false);
    }
  };

  const getScoreBadgeColor = (score) => {
    const num = Number(score || 0);
    if (num >= 80) return 'bg-emerald-100 text-emerald-700';
    if (num >= 60) return 'bg-blue-100 text-blue-700';
    if (num >= 40) return 'bg-amber-100 text-amber-700';
    return 'bg-rose-100 text-rose-700';
  };

  const handleOpenGrading = async (attemptRow) => {
    setGradingModalOpen(true);
    setLoadingAttempt(true);
    setGradingDetail(null);
    setGradeInputs({});
    try {
      const res = await resultAPI.getAttemptForGrading(attemptRow.id_percobaan);
      const data = res?.data || res;
      setGradingDetail(data);
      const initialGrades = {};
      (data?.questions || []).forEach((q) => {
        initialGrades[q.id_soal] = q.poin !== null && q.poin !== undefined ? String(q.poin) : '0';
      });
      setGradeInputs(initialGrades);
    } catch (err) {
      toast.error(err.message || 'Gagal memuat detail jawaban siswa');
      setGradingModalOpen(false);
    } finally {
      setLoadingAttempt(false);
    }
  };

  const handleSaveGrades = async (e) => {
    e.preventDefault();
    if (!gradingDetail?.attempt?.id_percobaan) return;

    setSavingGrades(true);
    try {
      const grades = (gradingDetail.questions || [])
        .filter((q) => q.jenis_soal === 'essai' || q.jenis_soal === 'isian_singkat')
        .map((q) => ({
          id_soal: q.id_soal,
          poin: parseFloat(gradeInputs[q.id_soal] || 0) || 0,
        }));
      await resultAPI.gradeAttempt(gradingDetail.attempt.id_percobaan, grades);
      toast.success('Nilai siswa berhasil disimpan!');
      setGradingModalOpen(false);
      fetchAll();
    } catch (err) {
      toast.error(err.message || 'Gagal menyimpan nilai siswa');
    } finally {
      setSavingGrades(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <RefreshCw className="w-10 h-10 text-purple-600 animate-spin mx-auto mb-3" />
          <p className="text-slate-600">Memuat nilai siswa...</p>
        </div>
      </div>
    );
  }

  const overall = analytics?.overall || {};
  const questionStats = analytics?.question_stats || [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() => navigate(-1)}
          >
            Kembali
          </Button>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Nilai & Hasil Siswa</h1>
            <p className="text-sm text-slate-500">{quiz?.judul || `Kuis #${quizId}`}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={fetchAll}
          >
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={FileSpreadsheet}
            disabled={exporting || results.length === 0}
            onClick={() => handleExport('xlsx')}
          >
            Export Excel
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={FileText}
            disabled={exporting || results.length === 0}
            onClick={() => handleExport('pdf')}
          >
            Export PDF
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-purple-50">
              <Users className="w-5 h-5 text-purple-600" />
            </div>
            <span className="text-sm text-slate-600">Siswa Mengerjakan</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {overall.unique_students ?? results.length}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-blue-50">
              <TrendingUp className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-sm text-slate-600">Rata-rata Nilai</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {overall.average_score ?? 0}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-emerald-50">
              <Trophy className="w-5 h-5 text-emerald-600" />
            </div>
            <span className="text-sm text-slate-600">Nilai Tertinggi</span>
          </div>
          <p className="text-2xl font-bold text-emerald-700">
            {overall.highest_score ?? 0}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-amber-50">
              <Award className="w-5 h-5 text-amber-600" />
            </div>
            <span className="text-sm text-slate-600">Nilai Terendah</span>
          </div>
          <p className="text-2xl font-bold text-slate-900">
            {overall.lowest_score ?? 0}
          </p>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-bold text-slate-900 text-lg">Daftar Nilai Siswa ({results.length})</h2>
        </div>

        {results.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Peringkat</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Nama Siswa</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Waktu Kirim</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Nilai</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-600 uppercase">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {results.map((r, idx) => {
                  const awaiting = r.status === 'submitted' || r.skor === null || r.skor === undefined;
                  return (
                    <tr key={r.id_percobaan} className="hover:bg-slate-50">
                      <td className="px-6 py-4 text-sm font-bold text-slate-700">#{idx + 1}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-900">{r.nama}</td>
                      <td className="px-6 py-4 text-sm text-slate-500">{r.email}</td>
                      <td className="px-6 py-4">
                        {awaiting ? (
                          <Badge variant="warning" size="sm">
                            <Clock className="w-3 h-3 mr-1" />
                            Menunggu Nilai
                          </Badge>
                        ) : (
                          <Badge variant="success" size="sm">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Dinilai
                          </Badge>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500">
                        {r.waktu_kirim ? new Date(r.waktu_kirim).toLocaleString('id-ID') : '-'}
                      </td>
                      <td className="px-6 py-4">
                        {awaiting ? (
                          <span className="text-xs font-semibold text-amber-700">Belum dinilai</span>
                        ) : (
                          <span className={`inline-block px-3 py-1 rounded-full text-sm font-bold ${getScoreBadgeColor(r.skor)}`}>
                            {Math.round(Number(r.skor || 0))}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button
                          variant={awaiting ? 'primary' : 'outline'}
                          size="sm"
                          icon={ClipboardCheck}
                          onClick={() => handleOpenGrading(r)}
                        >
                          {awaiting ? 'Nilai Sekarang' : 'Periksa'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-slate-500">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-slate-700">Belum ada siswa yang menyelesaikan kuis ini</p>
            <p className="text-sm text-slate-400 mt-1">Nilai akan otomatis muncul setelah siswa mengirim jawaban.</p>
          </div>
        )}
      </div>

      {/* Question Difficulty Breakdown */}
      {questionStats.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 text-lg flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-purple-600" />
            Analisis Per Soal
          </h2>
          <div className="space-y-3">
            {questionStats.map((qs, idx) => (
              <div key={qs.id_soal} className="p-4 rounded-lg border border-slate-200 bg-slate-50/50">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <p className="text-sm font-semibold text-slate-800">
                    {idx + 1}. {qs.pertanyaan}
                  </p>
                  <Badge variant="secondary" size="sm">
                    {qs.correct_percentage || 0}% Benar
                  </Badge>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-purple-600 rounded-full"
                    style={{ width: `${Math.min(100, Number(qs.correct_percentage || 0))}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {qs.correct_count || 0} dari {qs.total_answered || 0} jawaban benar
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Essay & Answer Grading Modal */}
      <Modal
        isOpen={gradingModalOpen}
        onClose={() => setGradingModalOpen(false)}
        title={`Pemeriksaan Jawaban${gradingDetail?.attempt?.nama_siswa ? ` - ${gradingDetail.attempt.nama_siswa}` : ''}`}
        size="2xl"
      >
        {loadingAttempt ? (
          <div className="py-10 text-center text-sm text-slate-500">Memuat jawaban siswa...</div>
        ) : gradingDetail ? (
          <form onSubmit={handleSaveGrades} className="space-y-4">
            <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-1">
              {(gradingDetail.questions || []).map((q, idx) => {
                const isEssay = q.jenis_soal === 'essai' || q.jenis_soal === 'isian_singkat';
                const maxBobot = Number(q.bobot || 1);
                return (
                  <div
                    key={q.id_soal}
                    className={`p-4 rounded-xl border ${
                      isEssay ? 'border-amber-200 bg-amber-50/40' : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-purple-700 text-sm">#{idx + 1}</span>
                        <Badge variant={isEssay ? 'warning' : 'info'} size="sm">
                          {isEssay ? 'Essai' : q.jenis_soal}
                        </Badge>
                      </div>
                      <span className="text-xs font-semibold text-slate-500">Bobot Maks: {maxBobot}</span>
                    </div>

                    <p className="text-sm font-semibold text-slate-900 mb-3">{q.pertanyaan}</p>

                    <div className="bg-white rounded-lg border border-slate-200 p-3 mb-3">
                      <p className="text-xs font-semibold text-slate-500 mb-1">Jawaban Siswa:</p>
                      <p className="text-sm text-slate-800 whitespace-pre-wrap">
                        {q.jawaban ? String(q.jawaban) : <span className="italic text-slate-400">(Tidak dijawab)</span>}
                      </p>
                    </div>

                    {q.kunci_jawaban && q.kunci_jawaban !== '-' && (
                      <p className="text-xs text-slate-500 mb-3">
                        Referensi/Kunci: <strong className="text-slate-700">{q.kunci_jawaban}</strong>
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/70">
                      {isEssay ? (
                        <>
                          <label className="text-xs font-bold text-slate-700">
                            Poin Essai (0 - {maxBobot}):
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            min={0}
                            max={maxBobot}
                            value={gradeInputs[q.id_soal] ?? '0'}
                            onChange={(e) =>
                              setGradeInputs({ ...gradeInputs, [q.id_soal]: e.target.value })
                            }
                            className="w-28 px-3 py-1.5 border border-slate-300 rounded-lg text-sm font-bold text-right bg-white focus:ring-2 focus:ring-purple-500"
                          />
                        </>
                      ) : (
                        <>
                          <span className="text-xs font-semibold text-slate-500">
                            Nilai Otomatis Tetap (Tidak Dapat Diubah)
                          </span>
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                              q.is_benar
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {q.is_benar ? 'Benar' : 'Salah'} ({Number(q.poin || 0)} / {maxBobot} poin)
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
              <Button variant="outline" size="md" onClick={() => setGradingModalOpen(false)}>
                Batal
              </Button>
              <Button variant="primary" size="md" type="submit" isLoading={savingGrades}>
                Simpan Nilai Akhir
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}

