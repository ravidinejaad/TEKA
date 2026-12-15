import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { quizAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { toast } from '../../components/ui/Toast';
import { Plus, Trash2, Save, ArrowLeft, Edit, RefreshCw } from 'lucide-react';

export default function EditQuizPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [quizData, setQuizData] = useState({
    id_kelas: '',
    judul: '',
    deskripsi: '',
    durasi_menit: 30,
    waktu_mulai: '',
    waktu_selesai: '',
    status: 'draft',
    bisa_coba_ulang: false,
    tampilkan_jawaban: true,
    tampilkan_pembahasan: true,
    memerlukan_kode: false,
    kode_akses: '',
    acak_soal: false,
    acak_opsi: false,
    batas_keluar: 3,
  });

  const [questions, setQuestions] = useState([]);
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [editingQuestionIndex, setEditingQuestionIndex] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState({
    pertanyaan: '',
    jenis_soal: 'pilihan_ganda',
    kunci_jawaban: '',
    pembahasan: '',
    bobot: 1,
    options: [
      { label: 'A', teks: '' },
      { label: 'B', teks: '' },
      { label: 'C', teks: '' },
      { label: 'D', teks: '' },
    ],
  });

  const toLocalDateInput = (val) => {
    if (!val) return '';
    const d = new Date(val);
    if (isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  useEffect(() => {
    fetchQuizDetail();
  }, [id]);

  const fetchQuizDetail = async () => {
    setLoading(true);
    try {
      const res = await quizAPI.getById(id);
      const q = res?.data || res;
      if (!q) {
        toast.error('Kuis tidak ditemukan');
        navigate('/teacher/quizzes');
        return;
      }

      setQuizData({
        id_kelas: q.id_kelas,
        judul: q.judul || '',
        deskripsi: q.deskripsi || '',
        durasi_menit: q.durasi_menit || 30,
        waktu_mulai: toLocalDateInput(q.waktu_mulai),
        waktu_selesai: toLocalDateInput(q.waktu_selesai),
        status: q.status || 'draft',
        bisa_coba_ulang: Boolean(q.bisa_coba_ulang),
        tampilkan_jawaban: Boolean(q.tampilkan_jawaban),
        tampilkan_pembahasan: Boolean(q.tampilkan_pembahasan),
        memerlukan_kode: Boolean(q.memerlukan_kode),
        kode_akses: q.kode_akses || '',
        acak_soal: Boolean(q.acak_soal),
        acak_opsi: Boolean(q.acak_opsi),
        batas_keluar:
          q.batas_keluar === null
            ? null
            : q.batas_keluar !== undefined
            ? Number(q.batas_keluar)
            : 3,
      });

      const normalizedQuestions = (q.questions || []).map((item) => ({
        id_soal: item.id_soal,
        pertanyaan: item.pertanyaan || '',
        jenis_soal: item.jenis_soal || 'pilihan_ganda',
        kunci_jawaban: item.kunci_jawaban || '',
        pembahasan: item.pembahasan || '',
        bobot: item.bobot || 1,
        options: (item.options || []).map((opt) => ({
          label: opt.label_opsi || opt.label,
          teks: opt.teks_opsi ?? opt.teks ?? '',
        })),
      }));

      setQuestions(normalizedQuestions);
    } catch (err) {
      toast.error(err.message || 'Gagal memuat detail kuis');
      navigate('/teacher/quizzes');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenQuestionModal = (index = null) => {
    if (index !== null) {
      setEditingQuestionIndex(index);
      const item = questions[index];
      setCurrentQuestion({
        ...item,
        options:
          item.options?.length > 0
            ? item.options.map((o) => ({ ...o }))
            : [
                { label: 'A', teks: '' },
                { label: 'B', teks: '' },
                { label: 'C', teks: '' },
                { label: 'D', teks: '' },
              ],
      });
    } else {
      setEditingQuestionIndex(null);
      setCurrentQuestion({
        pertanyaan: '',
        jenis_soal: 'pilihan_ganda',
        kunci_jawaban: '',
        pembahasan: '',
        bobot: 1,
        options: [
          { label: 'A', teks: '' },
          { label: 'B', teks: '' },
          { label: 'C', teks: '' },
          { label: 'D', teks: '' },
        ],
      });
    }
    setShowQuestionModal(true);
  };

  const handleSaveQuestion = () => {
    if (!currentQuestion.pertanyaan.trim()) {
      toast.error('Pertanyaan wajib diisi');
      return;
    }

    if (currentQuestion.jenis_soal === 'pilihan_ganda') {
      if (currentQuestion.options.some((opt) => !opt.teks.trim())) {
        toast.error('Semua opsi pilihan ganda harus diisi');
        return;
      }
      if (!currentQuestion.kunci_jawaban) {
        toast.error('Kunci jawaban harus dipilih');
        return;
      }
    } else if (currentQuestion.jenis_soal === 'benar_salah') {
      if (!currentQuestion.kunci_jawaban) {
        toast.error('Kunci jawaban Benar/Salah harus dipilih');
        return;
      }
    }

    if (editingQuestionIndex !== null) {
      const updated = [...questions];
      updated[editingQuestionIndex] = currentQuestion;
      setQuestions(updated);
      toast.success('Soal berhasil diupdate');
    } else {
      setQuestions([...questions, currentQuestion]);
      toast.success('Soal berhasil ditambahkan');
    }
    setShowQuestionModal(false);
  };

  const handleDeleteQuestion = (index) => {
    if (!window.confirm('Yakin ingin menghapus soal ini?')) return;
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!quizData.judul.trim()) {
      toast.error('Judul kuis wajib diisi');
      return;
    }
    if (questions.length === 0) {
      toast.error('Minimal harus ada 1 soal di dalam kuis');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...quizData,
        durasi_menit: parseInt(quizData.durasi_menit, 10) || 30,
        batas_keluar:
          quizData.batas_keluar === null
            ? null
            : quizData.batas_keluar === '' || quizData.batas_keluar === undefined
            ? 3
            : Math.max(0, parseInt(quizData.batas_keluar, 10) || 0),
        questions: questions.map((q, idx) => ({
          ...q,
          urutan: idx + 1,
        })),
      };

      await quizAPI.update(id, payload);
      toast.success('Kuis dan soal berhasil diperbarui!');
      navigate(-1);
    } catch (err) {
      toast.error(err.message || 'Gagal mengupdate kuis');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <RefreshCw className="w-8 h-8 text-purple-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={() => navigate(-1)} icon={ArrowLeft}>
          Kembali
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Edit Kuis & Soal</h1>
          <p className="text-sm text-slate-500">Ubah informasi kuis dan kelola daftar soalnya</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Info Kuis */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Informasi Kuis</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Judul Kuis *</label>
              <input
                type="text"
                required
                value={quizData.judul}
                onChange={(e) => setQuizData({ ...quizData, judul: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-1">Deskripsi</label>
              <textarea
                rows={2}
                value={quizData.deskripsi}
                onChange={(e) => setQuizData({ ...quizData, deskripsi: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Durasi (menit) *</label>
              <input
                type="number"
                min={1}
                required
                value={quizData.durasi_menit}
                onChange={(e) => setQuizData({ ...quizData, durasi_menit: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Status Kuis</label>
              <select
                value={quizData.status}
                onChange={(e) => setQuizData({ ...quizData, status: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white font-semibold text-slate-700"
              >
                <option value="draft">Draft (Disembunyikan dari siswa)</option>
                <option value="published">Published (Tersedia untuk siswa)</option>
                <option value="closed">Closed (Ditutup)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Waktu Mulai</label>
                <input
                  type="datetime-local"
                  value={quizData.waktu_mulai}
                  onChange={(e) => setQuizData({ ...quizData, waktu_mulai: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Waktu Selesai</label>
                <input
                  type="datetime-local"
                  value={quizData.waktu_selesai}
                  onChange={(e) => setQuizData({ ...quizData, waktu_selesai: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
          </div>

          {/* Checkboxes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-3 border-t">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={quizData.bisa_coba_ulang}
                onChange={(e) => setQuizData({ ...quizData, bisa_coba_ulang: e.target.checked })}
              />
              <span>Siswa bisa mencoba ulang kuis</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={quizData.tampilkan_jawaban}
                onChange={(e) => setQuizData({ ...quizData, tampilkan_jawaban: e.target.checked })}
              />
              <span>Tampilkan jawaban setelah selesai</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={quizData.tampilkan_pembahasan}
                onChange={(e) => setQuizData({ ...quizData, tampilkan_pembahasan: e.target.checked })}
              />
              <span>Tampilkan pembahasan</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={quizData.acak_soal}
                onChange={(e) => setQuizData({ ...quizData, acak_soal: e.target.checked })}
              />
              <span>Acak urutan soal</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={quizData.acak_opsi}
                onChange={(e) => setQuizData({ ...quizData, acak_opsi: e.target.checked })}
              />
              <span>Acak opsi jawaban</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={quizData.memerlukan_kode}
                onChange={(e) => setQuizData({ ...quizData, memerlukan_kode: e.target.checked })}
              />
              <span>Memerlukan kode akses</span>
            </label>
          </div>

          {Boolean(quizData.memerlukan_kode) && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Kode Akses Kuis</label>
              <input
                type="text"
                value={quizData.kode_akses}
                onChange={(e) => setQuizData({ ...quizData, kode_akses: e.target.value.toUpperCase() })}
                placeholder="Contoh: QUIZ123"
                maxLength={10}
                className="w-full sm:w-64 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 uppercase font-mono"
              />
            </div>
          )}

          <div className="pt-3 border-t space-y-2.5">
            <label className="block text-sm font-semibold text-slate-700">
              Kesempatan Keluar / Pindah Tab
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={quizData.batas_keluar === null}
                onChange={(e) =>
                  setQuizData({ ...quizData, batas_keluar: e.target.checked ? null : 3 })
                }
              />
              <span>Bebas keluar / pindah tab (tanpa batas)</span>
            </label>
            {quizData.batas_keluar !== null && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <input
                  type="number"
                  min={0}
                  max={99}
                  value={quizData.batas_keluar}
                  onChange={(e) => setQuizData({ ...quizData, batas_keluar: e.target.value })}
                  className="w-32 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 font-semibold"
                />
                <p className="text-xs text-slate-500">
                  Maksimal kesempatan keluar sebelum nilai otomatis menjadi 0 (0 = tidak boleh keluar sama sekali, 3 = boleh keluar 3x, ke-4 nilai 0).
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Questions List */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Daftar Soal ({questions.length})</h2>
            <Button type="button" variant="primary" size="sm" icon={Plus} onClick={() => handleOpenQuestionModal()}>
              Tambah Soal
            </Button>
          </div>

          {questions.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <p className="text-slate-600 mb-3">Belum ada soal dalam kuis ini</p>
              <Button type="button" variant="outline" size="sm" icon={Plus} onClick={() => handleOpenQuestionModal()}>
                Tambah Soal Pertama
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {questions.map((q, index) => (
                <div key={index} className="border border-slate-200 rounded-lg p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold text-purple-600">#{index + 1}</span>
                        <Badge
                          variant={
                            q.jenis_soal === 'pilihan_ganda'
                              ? 'info'
                              : q.jenis_soal === 'essai' || q.jenis_soal === 'isian_singkat'
                              ? 'warning'
                              : 'success'
                          }
                        >
                          {q.jenis_soal === 'pilihan_ganda'
                            ? 'Pilihan Ganda'
                            : q.jenis_soal === 'essai' || q.jenis_soal === 'isian_singkat'
                            ? 'Essai'
                            : 'Benar/Salah'}
                        </Badge>
                        <span className="text-xs text-slate-500">Bobot: {q.bobot}</span>
                      </div>
                      <p className="text-slate-900 font-medium mb-2">{q.pertanyaan}</p>
                      {q.jenis_soal === 'pilihan_ganda' && (
                        <div className="text-sm text-slate-600 space-y-1">
                          {q.options.map((opt, i) => (
                            <div
                              key={i}
                              className={
                                opt.label === q.kunci_jawaban || opt.teks === q.kunci_jawaban
                                  ? 'text-emerald-600 font-semibold'
                                  : ''
                              }
                            >
                              {opt.label}. {opt.teks}
                              {(opt.label === q.kunci_jawaban || opt.teks === q.kunci_jawaban) && ' '}
                            </div>
                          ))}
                        </div>
                      )}
                      {q.jenis_soal !== 'pilihan_ganda' && (
                        <p className="text-sm text-emerald-600 font-semibold">
                          Kunci Jawaban: {q.kunci_jawaban} 
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={Edit}
                        onClick={() => handleOpenQuestionModal(index)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        icon={Trash2}
                        onClick={() => handleDeleteQuestion(index)}
                        className="text-red-600 hover:bg-red-50"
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

        {/* Save Buttons */}
        <div className="flex gap-3">
          <Button type="button" variant="outline" size="lg" onClick={() => navigate(-1)} className="flex-1">
            Batal
          </Button>
          <Button type="submit" variant="primary" size="lg" isLoading={saving} icon={Save} className="flex-1">
            Simpan Perubahan Kuis
          </Button>
        </div>
      </form>

      {/* Question Modal */}
      {showQuestionModal && (
        <Modal
          isOpen={showQuestionModal}
          onClose={() => setShowQuestionModal(false)}
          title={editingQuestionIndex !== null ? 'Edit Soal' : 'Tambah Soal'}
          size="lg"
        >
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Jenis Soal</label>
              <select
                value={currentQuestion.jenis_soal}
                onChange={(e) =>
                  setCurrentQuestion({
                    ...currentQuestion,
                    jenis_soal: e.target.value,
                    kunci_jawaban: '',
                    options:
                      e.target.value === 'pilihan_ganda'
                        ? [
                            { label: 'A', teks: '' },
                            { label: 'B', teks: '' },
                            { label: 'C', teks: '' },
                            { label: 'D', teks: '' },
                          ]
                        : [],
                  })
                }
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="pilihan_ganda">Pilihan Ganda</option>
                <option value="essai">Essai</option>
                <option value="benar_salah">Benar/Salah</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Pertanyaan *</label>
              <textarea
                rows={3}
                value={currentQuestion.pertanyaan}
                onChange={(e) => setCurrentQuestion({ ...currentQuestion, pertanyaan: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            {currentQuestion.jenis_soal === 'pilihan_ganda' && (
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">Opsi Jawaban *</label>
                {currentQuestion.options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="edit_kunci"
                      checked={currentQuestion.kunci_jawaban === opt.label}
                      onChange={() => setCurrentQuestion({ ...currentQuestion, kunci_jawaban: opt.label })}
                    />
                    <span className="font-semibold w-6">{opt.label}.</span>
                    <input
                      type="text"
                      value={opt.teks}
                      onChange={(e) => {
                        const updated = [...currentQuestion.options];
                        updated[i] = { ...updated[i], teks: e.target.value };
                        setCurrentQuestion({ ...currentQuestion, options: updated });
                      }}
                      placeholder={`Opsi ${opt.label}`}
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                ))}
              </div>
            )}

            {currentQuestion.jenis_soal === 'benar_salah' && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Jawaban Benar *</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="edit_bs"
                      value="Benar"
                      checked={currentQuestion.kunci_jawaban?.toLowerCase() === 'benar'}
                      onChange={(e) => setCurrentQuestion({ ...currentQuestion, kunci_jawaban: e.target.value })}
                    />
                    <span>Benar</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="edit_bs"
                      value="Salah"
                      checked={currentQuestion.kunci_jawaban?.toLowerCase() === 'salah'}
                      onChange={(e) => setCurrentQuestion({ ...currentQuestion, kunci_jawaban: e.target.value })}
                    />
                    <span>Salah</span>
                  </label>
                </div>
              </div>
            )}

            {(currentQuestion.jenis_soal === 'essai' || currentQuestion.jenis_soal === 'isian_singkat') && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Panduan / Referensi Jawaban (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={currentQuestion.kunci_jawaban === '-' ? '' : currentQuestion.kunci_jawaban}
                  onChange={(e) => setCurrentQuestion({ ...currentQuestion, kunci_jawaban: e.target.value })}
                  placeholder="Catatan referensi penilaian untuk pengajar (opsional)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                />
                <p className="text-xs text-amber-700 mt-1">
                  * Soal Essai akan diperiksa dan dinilai langsung oleh pengajar.
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Pembahasan (Opsional)</label>
              <textarea
                rows={2}
                value={currentQuestion.pembahasan}
                onChange={(e) => setCurrentQuestion({ ...currentQuestion, pembahasan: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1">Bobot Nilai</label>
              <input
                type="number"
                min={1}
                step="0.5"
                value={currentQuestion.bobot}
                onChange={(e) => setCurrentQuestion({ ...currentQuestion, bobot: e.target.value })}
                className="w-32 px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowQuestionModal(false)} className="flex-1">
                Batal
              </Button>
              <Button type="button" variant="primary" onClick={handleSaveQuestion} className="flex-1">
                Simpan Soal
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
