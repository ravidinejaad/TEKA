import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { teacherAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { toast } from '../../components/ui/Toast';
import { 
  Plus, 
  Trash2, 
  Save, 
  ArrowLeft,
  Clock,
  Calendar,
  Lock,
  Shuffle,
  Eye,
  EyeOff,
  Edit
} from 'lucide-react';

export default function CreateQuizPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClassId = searchParams.get('classId');

  const [loading, setLoading] = useState(false);
  const [classesList, setClassesList] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState(queryClassId || '');
  const [classData, setClassData] = useState(null);
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [editingQuestionIndex, setEditingQuestionIndex] = useState(null);

  // Form Data
  const [quizData, setQuizData] = useState({
    judul: '',
    deskripsi: '',
    durasi_menit: 30,
    waktu_mulai: '',
    waktu_selesai: '',
    bisa_coba_ulang: true,
    tampilkan_jawaban: true,
    tampilkan_pembahasan: true,
    memerlukan_kode: false,
    kode_akses: '',
    acak_soal: false,
    acak_opsi: false,
    batas_keluar: 3,
  });

  const [questions, setQuestions] = useState([]);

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
    ]
  });

  useEffect(() => {
    fetchClassData();
  }, [queryClassId]);

  const fetchClassData = async () => {
    try {
      const response = await teacherAPI.getClasses();
      const classes = response?.data?.classes || response?.classes || [];
      setClassesList(classes);
      const targetId = queryClassId || (classes[0]?.id_kelas ? String(classes[0].id_kelas) : '');
      if (targetId) {
        setSelectedClassId(targetId);
        const foundClass = classes.find(c => String(c.id_kelas) === String(targetId));
        if (foundClass) setClassData(foundClass);
      }
    } catch (error) {
      console.error('Error fetching class:', error);
      toast.error('Gagal memuat data kelas');
    }
  };

  const handleOpenQuestionModal = (index = null) => {
    if (index !== null) {
      // Edit existing question
      setEditingQuestionIndex(index);
      setCurrentQuestion(questions[index]);
    } else {
      // Add new question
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
        ]
      });
    }
    setShowQuestionModal(true);
  };

  const handleSaveQuestion = () => {
    // Validation
    if (!currentQuestion.pertanyaan.trim()) {
      toast.error('Pertanyaan wajib diisi');
      return;
    }

    if (currentQuestion.jenis_soal === 'pilihan_ganda') {
      const hasEmptyOption = currentQuestion.options.some(opt => !opt.teks.trim());
      if (hasEmptyOption) {
        toast.error('Semua opsi harus diisi');
        return;
      }
      if (!currentQuestion.kunci_jawaban) {
        toast.error('Kunci jawaban harus dipilih');
        return;
      }
    } else if (currentQuestion.jenis_soal === 'benar_salah') {
      if (!currentQuestion.kunci_jawaban) {
        toast.error('Kunci jawaban harus dipilih (benar/salah)');
        return;
      }
    }

    if (editingQuestionIndex !== null) {
      // Update existing question
      const updated = [...questions];
      updated[editingQuestionIndex] = currentQuestion;
      setQuestions(updated);
      toast.success('Soal berhasil diupdate');
    } else {
      // Add new question
      setQuestions([...questions, currentQuestion]);
      toast.success('Soal berhasil ditambahkan');
    }

    setShowQuestionModal(false);
  };

  const handleDeleteQuestion = (index) => {
    if (!window.confirm('Yakin ingin menghapus soal ini?')) return;
    const updated = questions.filter((_, i) => i !== index);
    setQuestions(updated);
    toast.success('Soal berhasil dihapus');
  };

  const handleSubmitQuiz = async (e) => {
    e.preventDefault();

    // Validation
    if (!quizData.judul.trim()) {
      toast.error('Judul kuis wajib diisi');
      return;
    }

    if (questions.length === 0) {
      toast.error('Tambahkan minimal 1 soal');
      return;
    }

    if (!quizData.waktu_mulai || !quizData.waktu_selesai) {
      toast.error('Waktu mulai dan selesai wajib diisi');
      return;
    }

    const targetClassId = queryClassId || selectedClassId;
    if (!targetClassId) {
      toast.error('Pilih kelas terlebih dahulu');
      return;
    }

    setLoading(true);
    try {
      // Create quiz with questions
      const payload = {
        ...quizData,
        batas_keluar:
          quizData.batas_keluar === null
            ? null
            : quizData.batas_keluar === '' || quizData.batas_keluar === undefined
            ? 3
            : Math.max(0, parseInt(quizData.batas_keluar, 10) || 0),
        id_kelas: targetClassId,
        questions: questions.map((q, index) => ({
          ...q,
          urutan: index + 1
        }))
      };

      await teacherAPI.createQuiz(payload);
      toast.success('Kuis berhasil dibuat!');
      navigate(queryClassId ? `/teacher/class-detail?classId=${targetClassId}` : '/teacher/quizzes');
    } catch (error) {
      console.error('Create quiz error:', error);
      toast.error(error.message || 'Gagal membuat kuis');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate(queryClassId ? `/teacher/class-detail?classId=${queryClassId}` : '/teacher/quizzes')}
          icon={ArrowLeft}
        >
          Kembali
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Buat Kuis Baru</h1>
          {classData && (
            <p className="text-sm text-slate-600">Kelas: {classData.nama_kelas}</p>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmitQuiz} className="space-y-6">
        {/* Info Kuis */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Informasi Kuis</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {!queryClassId && (
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Pilih Kelas *
                </label>
                <select
                  value={selectedClassId}
                  onChange={(e) => {
                    setSelectedClassId(e.target.value);
                    const found = classesList.find(c => String(c.id_kelas) === String(e.target.value));
                    setClassData(found || null);
                  }}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option value="">-- Pilih Kelas --</option>
                  {classesList.map((cls) => (
                    <option key={cls.id_kelas} value={cls.id_kelas}>
                      {cls.nama_kelas}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Judul Kuis *
              </label>
              <input
                type="text"
                value={quizData.judul}
                onChange={(e) => setQuizData({ ...quizData, judul: e.target.value })}
                placeholder="Contoh: Ulangan Harian Matematika"
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Deskripsi
              </label>
              <textarea
                value={quizData.deskripsi}
                onChange={(e) => setQuizData({ ...quizData, deskripsi: e.target.value })}
                placeholder="Deskripsi kuis (opsional)"
                rows={3}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Durasi (menit) *
              </label>
              <input
                type="number"
                min="1"
                value={quizData.durasi_menit}
                onChange={(e) => setQuizData({ ...quizData, durasi_menit: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Waktu Mulai *
              </label>
              <input
                type="datetime-local"
                value={quizData.waktu_mulai}
                onChange={(e) => setQuizData({ ...quizData, waktu_mulai: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Waktu Selesai *
              </label>
              <input
                type="datetime-local"
                value={quizData.waktu_selesai}
                onChange={(e) => setQuizData({ ...quizData, waktu_selesai: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>
          </div>

          {/* Settings */}
          <div className="mt-6 pt-6 border-t border-slate-200">
            <h3 className="font-semibold text-slate-900 mb-4">Pengaturan</h3>
            <div className="space-y-3">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={quizData.bisa_coba_ulang}
                  onChange={(e) => setQuizData({ ...quizData, bisa_coba_ulang: e.target.checked })}
                  className="w-5 h-5 text-purple-600 rounded"
                />
                <span className="text-sm text-slate-700">Izinkan siswa coba ulang</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={quizData.tampilkan_jawaban}
                  onChange={(e) => setQuizData({ ...quizData, tampilkan_jawaban: e.target.checked })}
                  className="w-5 h-5 text-purple-600 rounded"
                />
                <span className="text-sm text-slate-700">Tampilkan jawaban setelah selesai</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={quizData.tampilkan_pembahasan}
                  onChange={(e) => setQuizData({ ...quizData, tampilkan_pembahasan: e.target.checked })}
                  className="w-5 h-5 text-purple-600 rounded"
                />
                <span className="text-sm text-slate-700">Tampilkan pembahasan</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={quizData.acak_soal}
                  onChange={(e) => setQuizData({ ...quizData, acak_soal: e.target.checked })}
                  className="w-5 h-5 text-purple-600 rounded"
                />
                <span className="text-sm text-slate-700">Acak urutan soal</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={quizData.acak_opsi}
                  onChange={(e) => setQuizData({ ...quizData, acak_opsi: e.target.checked })}
                  className="w-5 h-5 text-purple-600 rounded"
                />
                <span className="text-sm text-slate-700">Acak urutan opsi jawaban</span>
              </label>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={quizData.memerlukan_kode}
                  onChange={(e) => setQuizData({ ...quizData, memerlukan_kode: e.target.checked })}
                  className="w-5 h-5 text-purple-600 rounded"
                />
                <span className="text-sm text-slate-700">Memerlukan kode akses</span>
              </label>

              {Boolean(quizData.memerlukan_kode) && (
                <div className="ml-8">
                  <input
                    type="text"
                    value={quizData.kode_akses}
                    onChange={(e) => setQuizData({ ...quizData, kode_akses: e.target.value.toUpperCase() })}
                    placeholder="Masukkan kode akses (contoh: MATH01)"
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    maxLength={10}
                  />
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <label className="block text-sm font-semibold text-slate-700">
                  Kesempatan Keluar / Pindah Tab
                </label>
                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={quizData.batas_keluar === null}
                    onChange={(e) =>
                      setQuizData({ ...quizData, batas_keluar: e.target.checked ? null : 3 })
                    }
                    className="w-4 h-4 text-purple-600 rounded"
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
          </div>
        </div>

        {/* Daftar Soal */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">
              Soal ({questions.length})
            </h2>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => handleOpenQuestionModal()}
              icon={Plus}
            >
              Tambah Soal
            </Button>
          </div>

          {questions.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
              <p className="text-slate-600 mb-4">Belum ada soal ditambahkan</p>
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => handleOpenQuestionModal()}
                icon={Plus}
              >
                Tambah Soal Pertama
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {questions.map((q, index) => (
                <div
                  key={index}
                  className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-bold text-purple-600">#{index + 1}</span>
                        <Badge variant={
                          q.jenis_soal === 'pilihan_ganda' ? 'info' :
                          (q.jenis_soal === 'essai' || q.jenis_soal === 'isian_singkat') ? 'warning' : 'success'
                        }>
                          {q.jenis_soal === 'pilihan_ganda' ? 'Pilihan Ganda' :
                           (q.jenis_soal === 'essai' || q.jenis_soal === 'isian_singkat') ? 'Essai' : 'Benar/Salah'}
                        </Badge>
                        <span className="text-sm text-slate-600">Bobot: {q.bobot}</span>
                      </div>
                      <p className="text-slate-900 mb-2">{q.pertanyaan}</p>
                      {q.jenis_soal === 'pilihan_ganda' && (
                        <div className="text-sm text-slate-600 space-y-1">
                          {q.options.map((opt, i) => (
                            <div key={i} className={opt.label === q.kunci_jawaban ? 'text-green-600 font-semibold' : ''}>
                              {opt.label}. {opt.teks}
                              {opt.label === q.kunci_jawaban && ' '}
                            </div>
                          ))}
                        </div>
                      )}
                      {q.jenis_soal === 'benar_salah' && (
                        <div className="text-sm">
                          <span className="text-green-600 font-semibold">
                            Jawaban: {q.kunci_jawaban?.toLowerCase() === 'benar' ? 'Benar' : 'Salah'} 
                          </span>
                        </div>
                      )}
                      {(q.jenis_soal === 'essai' || q.jenis_soal === 'isian_singkat') && (
                        <div className="text-sm text-amber-700 font-medium">
                          Dinilai manual oleh pengajar{q.kunci_jawaban && q.kunci_jawaban !== '-' ? ` (Referensi: ${q.kunci_jawaban})` : ''}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenQuestionModal(index)}
                        icon={Edit}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteQuestion(index)}
                        icon={Trash2}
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

        {/* Submit Button */}
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => navigate(queryClassId ? `/teacher/class-detail?classId=${queryClassId}` : '/teacher/quizzes')}
            className="flex-1"
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={loading || questions.length === 0}
            icon={Save}
            className="flex-1"
          >
            {loading ? 'Menyimpan...' : 'Simpan & Publikasikan'}
          </Button>
        </div>
      </form>

      {/* Modal Tambah/Edit Soal */}
      {showQuestionModal && (
        <Modal
          isOpen={showQuestionModal}
          onClose={() => setShowQuestionModal(false)}
          title={editingQuestionIndex !== null ? 'Edit Soal' : 'Tambah Soal'}
          size="large"
        >
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Jenis Soal
              </label>
              <select
                value={currentQuestion.jenis_soal}
                onChange={(e) => setCurrentQuestion({ 
                  ...currentQuestion, 
                  jenis_soal: e.target.value,
                  kunci_jawaban: '',
                  options: e.target.value === 'pilihan_ganda' ? [
                    { label: 'A', teks: '' },
                    { label: 'B', teks: '' },
                    { label: 'C', teks: '' },
                    { label: 'D', teks: '' },
                  ] : []
                })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="pilihan_ganda">Pilihan Ganda</option>
                <option value="essai">Essai</option>
                <option value="benar_salah">Benar/Salah</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Pertanyaan *
              </label>
              <textarea
                value={currentQuestion.pertanyaan}
                onChange={(e) => setCurrentQuestion({ ...currentQuestion, pertanyaan: e.target.value })}
                placeholder="Tulis pertanyaan..."
                rows={4}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                required
              />
            </div>

            {/* Pilihan Ganda Options */}
            {currentQuestion.jenis_soal === 'pilihan_ganda' && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Opsi Jawaban *
                </label>
                <div className="space-y-2">
                  {currentQuestion.options.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="kunci"
                        checked={currentQuestion.kunci_jawaban === opt.label}
                        onChange={() => setCurrentQuestion({ ...currentQuestion, kunci_jawaban: opt.label })}
                        className="w-5 h-5 text-purple-600"
                      />
                      <span className="font-semibold text-slate-700 w-6">{opt.label}.</span>
                      <input
                        type="text"
                        value={opt.teks}
                        onChange={(e) => {
                          const updated = [...currentQuestion.options];
                          updated[i].teks = e.target.value;
                          setCurrentQuestion({ ...currentQuestion, options: updated });
                        }}
                        placeholder={`Opsi ${opt.label}`}
                        className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                        required
                      />
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  * Pilih radio button untuk menandai jawaban yang benar
                </p>
              </div>
            )}

            {/* Benar/Salah */}
            {currentQuestion.jenis_soal === 'benar_salah' && (
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Jawaban Benar *
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="benar_salah"
                      value="benar"
                      checked={currentQuestion.kunci_jawaban === 'benar'}
                      onChange={(e) => setCurrentQuestion({ ...currentQuestion, kunci_jawaban: e.target.value })}
                      className="w-5 h-5 text-purple-600"
                    />
                    <span>Benar</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="benar_salah"
                      value="salah"
                      checked={currentQuestion.kunci_jawaban === 'salah'}
                      onChange={(e) => setCurrentQuestion({ ...currentQuestion, kunci_jawaban: e.target.value })}
                      className="w-5 h-5 text-purple-600"
                    />
                    <span>Salah</span>
                  </label>
                </div>
              </div>
            )}

            {/* Essai */}
            {(currentQuestion.jenis_soal === 'essai' || currentQuestion.jenis_soal === 'isian_singkat') && (
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700">
                  Panduan / Referensi Jawaban (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={currentQuestion.kunci_jawaban === '-' ? '' : currentQuestion.kunci_jawaban}
                  onChange={(e) => setCurrentQuestion({ ...currentQuestion, kunci_jawaban: e.target.value })}
                  placeholder="Catatan panduan penilaian untuk pengajar (opsional)"
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                />
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="text-xs text-amber-800">
                    Soal Essai akan diperiksa dan dinilai langsung oleh pengajar. Nilai akhir siswa tidak langsung keluar sebelum pengajar selesai menilai.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Pembahasan (Opsional)
              </label>
              <textarea
                value={currentQuestion.pembahasan}
                onChange={(e) => setCurrentQuestion({ ...currentQuestion, pembahasan: e.target.value })}
                placeholder="Penjelasan jawaban..."
                rows={3}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Bobot Nilai
              </label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={currentQuestion.bobot}
                onChange={(e) => setCurrentQuestion({ ...currentQuestion, bobot: parseFloat(e.target.value) })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowQuestionModal(false)}
                className="flex-1"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={handleSaveQuestion}
                className="flex-1"
              >
                {editingQuestionIndex !== null ? 'Update Soal' : 'Simpan Soal'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
