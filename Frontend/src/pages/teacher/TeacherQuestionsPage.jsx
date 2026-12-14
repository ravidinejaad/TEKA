import React, { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { questionAPI, teacherAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import Loader from '../../components/ui/Loader';
import { toast } from '../../components/ui/Toast';
import {
  Plus,
  Edit,
  Trash2,
  FileQuestion,
  Search,
  Upload,
  Download,
  CircleDot,
  CheckSquare,
  FileText,
  CheckCircle2,
  Type,
  X,
  AlertCircle,
} from 'lucide-react';

export default function TeacherQuestionsPage() {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [questionToDelete, setQuestionToDelete] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [importing, setImporting] = useState(false);

  const [formData, setFormData] = useState({
    pertanyaan: '',
    jenis_soal: 'pilihan_ganda',
    kunci_jawaban: '',
    pembahasan: '',
    options: ['', '', '', ''],
    multiple_choice: false,
  });

  const { data: questionsData, loading, refetch } = useApi(
    () => questionAPI.getAll({ page: 1, limit: 100, search, jenis_soal: filterType !== 'all' ? filterType : undefined }),
    [search, filterType]
  );

  const { data: teacherQuizzesData } = useApi(() => teacherAPI.getQuizzes(), []);
  const teacherQuizzes = teacherQuizzesData?.data?.quizzes || teacherQuizzesData?.quizzes || [];

  const questions = questionsData?.data?.questions || questionsData?.questions || [];

  const handleOpenModal = (question = null) => {
    if (question) {
      setEditingQuestion(question);
      
      // Parse kunci_jawaban for multiple answers
      let kunciJawaban = question.kunci_jawaban;
      let isMultipleChoice = false;
      try {
        if (Array.isArray(JSON.parse(kunciJawaban))) {
          isMultipleChoice = true;
          kunciJawaban = JSON.stringify(JSON.parse(kunciJawaban));
        }
      } catch (e) {
        // Not JSON, leave as is
      }

      setFormData({
        pertanyaan: question.pertanyaan,
        jenis_soal: question.jenis_soal,
        kunci_jawaban: kunciJawaban,
        pembahasan: question.pembahasan || '',
        options: question.options?.length > 0 
          ? question.options.map(opt => opt.teks_opsi)
          : ['', '', '', ''],
        multiple_choice: isMultipleChoice,
      });
    } else {
      setEditingQuestion(null);
      setFormData({
        pertanyaan: '',
        jenis_soal: 'pilihan_ganda',
        kunci_jawaban: '',
        pembahasan: '',
        options: ['', '', '', ''],
        multiple_choice: false,
      });
    }
    setModalOpen(true);
  };

  const handleSaveQuestion = async () => {
    if (!formData.pertanyaan.trim()) {
      toast.error('Pertanyaan wajib diisi');
      return;
    }
    if (!formData.kunci_jawaban.trim()) {
      toast.error('Kunci jawaban wajib diisi');
      return;
    }

    // Validation for essai type
    if (formData.jenis_soal === 'essai') {
      if (formData.kunci_jawaban.trim().length < 5) {
        toast.error('Kunci jawaban essai minimal 5 karakter (keywords)');
        return;
      }
    }

    // Validation for pilihan_ganda_multiple type
    if (formData.jenis_soal === 'pilihan_ganda_multiple') {
      try {
        const correctAnswers = JSON.parse(formData.kunci_jawaban);
        if (!Array.isArray(correctAnswers)) {
          toast.error('Format jawaban harus array JSON: ["A","B","D"]');
          return;
        }
        if (correctAnswers.length < 2) {
          toast.error('Minimal 2 jawaban benar untuk pilihan ganda berganda');
          return;
        }
        // Validate each answer is single letter A-Z
        if (!correctAnswers.every(ans => /^[A-Z]$/.test(ans))) {
          toast.error('Setiap jawaban harus huruf tunggal (A-Z)');
          return;
        }
      } catch (e) {
        toast.error('Format jawaban harus array JSON: ["A","B","D"]');
        return;
      }
    }

    const payload = {
      pertanyaan: formData.pertanyaan,
      jenis_soal: formData.jenis_soal,
      kunci_jawaban: formData.kunci_jawaban,
      pembahasan: formData.pembahasan,
    };

    if (formData.jenis_soal === 'pilihan_ganda' || formData.jenis_soal === 'pilihan_ganda_multiple') {
      const validOptions = formData.options.filter(opt => opt.trim());
      if (validOptions.length < 2) {
        toast.error('Minimal 2 opsi untuk pilihan ganda');
        return;
      }
      payload.options = validOptions;
      payload.multiple_choice = formData.jenis_soal === 'pilihan_ganda_multiple';
    }

    try {
      if (editingQuestion) {
        await questionAPI.update(editingQuestion.id_soal, payload);
        toast.success('Soal berhasil diupdate');
      } else {
        await questionAPI.create(payload);
        toast.success('Soal berhasil dibuat');
      }
      setModalOpen(false);
      refetch();
    } catch (error) {
      toast.error(error.message || 'Gagal menyimpan soal');
    }
  };

  const handleDeleteQuestion = async () => {
    try {
      await questionAPI.delete(questionToDelete.id_soal);
      toast.success('Soal berhasil dihapus');
      setDeleteModalOpen(false);
      setQuestionToDelete(null);
      refetch();
    } catch (error) {
      toast.error(error.message || 'Gagal menghapus soal');
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await teacherAPI.downloadTemplate();
      const url = window.URL.createObjectURL(new Blob([response]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Template_Import_Soal.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Template berhasil didownload');
    } catch (error) {
      console.error('Download template error:', error);
      toast.error('Gagal mendownload template');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'text/csv'
      ];
      if (!validTypes.includes(file.type)) {
        toast.error('Format file harus .xlsx, .xls, atau .csv');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Ukuran file maksimal 5MB');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleImportQuestions = async () => {
    if (!selectedFile) {
      toast.error('Pilih file terlebih dahulu');
      return;
    }
    if (!selectedQuizId) {
      toast.error('Pilih kuis tujuan terlebih dahulu');
      return;
    }

    try {
      setImporting(true);
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('quizId', selectedQuizId);

      const response = await teacherAPI.importQuestions(formData);
      
      toast.success(response.message || `${response.data.success} soal berhasil diimport`);
      
      if (response.data.errors && response.data.errors.length > 0) {
        console.warn('Import errors:', response.data.errors);
        toast.warning(`${response.data.failed} soal gagal diimport. Cek console untuk detail.`);
      }

      setImportModalOpen(false);
      setSelectedFile(null);
      setSelectedQuizId('');
      refetch();
    } catch (error) {
      console.error('Import error:', error);
      toast.error(error.message || 'Gagal mengimport soal');
    } finally {
      setImporting(false);
    }
  };

  const getTypeLabel = (type) => {
    const labels = {
      pilihan_ganda: 'Pilihan Ganda',
      pilihan_ganda_multiple: 'Pilihan Ganda Berganda',
      essai: 'Essai',
      benar_salah: 'Benar/Salah',
      isian_singkat: 'Isian Singkat (Esai Singkat)',
    };
    return labels[type] || type;
  };

  const getTypeColor = (type) => {
    const colors = {
      pilihan_ganda: 'primary',
      pilihan_ganda_multiple: 'info',
      essai: 'warning',
      benar_salah: 'success',
      isian_singkat: 'secondary',
    };
    return colors[type] || 'secondary';
  };

  if (loading) return <Loader fullScreen text="Memuat bank soal..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Bank Soal</h1>
          <p className="text-sm text-slate-500 mt-1">Kelola soal untuk kuis Anda</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="md" icon={Download} onClick={handleDownloadTemplate}>
            Download Template
          </Button>
          <Button variant="secondary" size="md" icon={Upload} onClick={() => setImportModalOpen(true)}>
            Import Excel
          </Button>
          <Button variant="primary" size="md" icon={Plus} onClick={() => handleOpenModal()}>
            Tambah Soal Baru
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari soal..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="sm:w-48 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">Semua Jenis</option>
            <option value="pilihan_ganda">Pilihan Ganda</option>
            <option value="pilihan_ganda_multiple">Pilihan Ganda Berganda</option>
            <option value="essai">Essai</option>
            <option value="benar_salah">Benar/Salah</option>
            <option value="isian_singkat">Isian Singkat (Esai Singkat)</option>
          </select>
        </div>
      </div>

      {/* Questions List */}
      {questions.length > 0 ? (
        <div className="grid gap-4">
          {questions.map((q) => (
            <div key={q.id_soal} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant={getTypeColor(q.jenis_soal)} size="sm">
                      {getTypeLabel(q.jenis_soal)}
                    </Badge>
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-2">{q.pertanyaan}</h3>
                  
                  {q.jenis_soal === 'pilihan_ganda' || q.jenis_soal === 'pilihan_ganda_multiple' ? (
                    q.options && (
                      <div className="mt-3 space-y-1">
                        {q.options.map((opt, idx) => (
                          <div key={opt.id_opsi} className="text-sm text-slate-600 flex items-center gap-2">
                            <span className="font-semibold text-slate-400">{opt.label_opsi}.</span>
                            <span>{opt.teks_opsi}</span>
                          </div>
                        ))}
                      </div>
                    )
                  ) : q.jenis_soal === 'essai' ? (
                    <div className="mt-3 text-sm text-slate-600">
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Jenis: Essai</span>
                    </div>
                  ) : null}
                  
                  <div className="mt-3 text-sm">
                    <span className="text-slate-500">Jawaban: </span>
                    <span className="font-semibold text-emerald-600">
                      {q.jenis_soal === 'pilihan_ganda_multiple' 
                        ? JSON.stringify(JSON.parse(q.kunci_jawaban || '[]')).replace(/"/g, '').replace(/[\[\]]/g, '')
                        : q.jenis_soal === 'essai'
                        ? (q.kunci_jawaban || '').substring(0, 50) + (q.kunci_jawaban?.length > 50 ? '...' : '')
                        : q.kunci_jawaban
                      }
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    icon={Edit}
                    onClick={() => handleOpenModal(q)}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    icon={Trash2}
                    onClick={() => {
                      setQuestionToDelete(q);
                      setDeleteModalOpen(true);
                    }}
                    className="text-red-600 hover:bg-red-50"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
          <FileQuestion className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">Belum Ada Soal</h3>
          <p className="text-sm text-slate-500 mb-6">Buat soal pertama Anda untuk memulai</p>
          <Button variant="primary" size="md" icon={Plus} onClick={() => handleOpenModal()}>
            Tambah Soal
          </Button>
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingQuestion ? 'Edit Soal' : 'Tambah Soal Baru'}
        size="2xl"
      >
        <div className="space-y-5">
          {/* Step 1: Pilih Jenis Soal */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="bg-purple-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">1</span>
              <label className="text-sm font-bold text-slate-900">Pilih Jenis Soal</label>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[
                { value: 'pilihan_ganda', label: 'Pilihan\nGanda', Icon: CircleDot },
                { value: 'pilihan_ganda_multiple', label: 'Jawaban\n>1', Icon: CheckSquare },
                { value: 'essai', label: 'Essai', Icon: FileText },
                { value: 'benar_salah', label: 'Benar/\nSalah', Icon: CheckCircle2 },
                { value: 'isian_singkat', label: 'Isian\nSingkat', Icon: Type },
              ].map((type) => {
                const TypeIcon = type.Icon;
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, jenis_soal: type.value })}
                    className={`p-3 rounded-lg border-2 transition-all text-center font-semibold text-sm ${
                      formData.jenis_soal === type.value
                        ? 'border-purple-500 bg-purple-50 text-purple-900'
                        : 'border-slate-200 bg-white hover:border-purple-300 text-slate-700'
                    }`}
                  >
                    <TypeIcon className="w-5 h-5 mx-auto mb-1.5" />
                    <div className="whitespace-pre-line text-xs leading-tight">{type.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Pertanyaan */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="bg-purple-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">2</span>
              <label className="text-sm font-bold text-slate-900">Isi Pertanyaan *</label>
            </div>
            <textarea
              value={formData.pertanyaan}
              onChange={(e) => setFormData({ ...formData, pertanyaan: e.target.value })}
              rows={3}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none bg-white"
              placeholder="Tulis pertanyaan di sini..."
            />
            <div className="flex justify-between mt-2">
              <p className="text-xs text-slate-500">
                {formData.pertanyaan.length} / 500 karakter
              </p>
              {!formData.pertanyaan.trim() && (
                <p className="text-xs text-red-500 inline-flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Wajib diisi
                </p>
              )}
            </div>
          </div>

          {/* Step 3: Conditional Fields */}
          {formData.jenis_soal === 'pilihan_ganda' || formData.jenis_soal === 'pilihan_ganda_multiple' ? (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="bg-purple-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">3</span>
                <label className="text-sm font-bold text-slate-900">Pilihan Jawaban *</label>
              </div>
              <div className="space-y-3">
                {formData.options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center font-bold text-purple-600 flex-shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </div>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const newOptions = [...formData.options];
                        newOptions[idx] = e.target.value;
                        setFormData({ ...formData, options: newOptions });
                      }}
                      placeholder={`Opsi ${String.fromCharCode(65 + idx)}`}
                      className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white"
                    />
                    {formData.options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          const newOptions = formData.options.filter((_, i) => i !== idx);
                          setFormData({ ...formData, options: newOptions });
                        }}
                        className="p-2 hover:bg-red-50 rounded text-red-600 font-bold hover:text-red-700"
                        title="Hapus opsi"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <button
                onClick={() => setFormData({ ...formData, options: [...formData.options, ''] })}
                className="mt-3 text-sm text-purple-600 hover:text-purple-700 font-semibold hover:underline"
              >
                + Tambah Opsi
              </button>
            </div>
          ) : null}

          {/* Step 3/4: Kunci Jawaban */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="bg-purple-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">
                {formData.jenis_soal === 'pilihan_ganda' || formData.jenis_soal === 'pilihan_ganda_multiple' ? '4' : '3'}
              </span>
              <label className="text-sm font-bold text-slate-900">Kunci Jawaban *</label>
            </div>

            {formData.jenis_soal === 'benar_salah' ? (
              <select
                value={formData.kunci_jawaban}
                onChange={(e) => setFormData({ ...formData, kunci_jawaban: e.target.value })}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white"
              >
                <option value="">-- Pilih Jawaban --</option>
                <option value="Benar"> Benar</option>
                <option value="Salah"> Salah</option>
              </select>
            ) : formData.jenis_soal === 'essai' ? (
              <div className="space-y-3">
                <textarea
                  value={formData.kunci_jawaban}
                  onChange={(e) => setFormData({ ...formData, kunci_jawaban: e.target.value })}
                  placeholder="Kata kunci utama (pisahkan dengan koma)&#10;Contoh: fotosintesis, cahaya, klorofil, air"
                  rows={2}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 resize-none bg-white"
                />
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-1">
                  <p className="text-xs text-blue-900 font-semibold"> Tips:</p>
                  <p className="text-xs text-blue-800">• Auto-graded 50% jika mengandung kata kunci ini</p>
                  <p className="text-xs text-blue-800">• 50% sisanya untuk penilaian manual oleh Anda</p>
                </div>
              </div>
            ) : formData.jenis_soal === 'pilihan_ganda_multiple' ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={formData.kunci_jawaban}
                  onChange={(e) => setFormData({ ...formData, kunci_jawaban: e.target.value })}
                  placeholder='Format: ["A","B","D"]'
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 font-mono text-sm bg-white"
                />
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 space-y-1">
                  <p className="text-xs text-blue-900 font-semibold"> Tips:</p>
                  <p className="text-xs text-blue-800">• Format: ["A","B","D"] - Minimum 2 jawaban benar</p>
                  <p className="text-xs text-blue-800">• Siswa harus pilih SEMUA jawaban benar untuk skor penuh</p>
                </div>
              </div>
            ) : (
              <input
                type="text"
                value={formData.kunci_jawaban}
                onChange={(e) => setFormData({ ...formData, kunci_jawaban: e.target.value })}
                placeholder={
                  formData.jenis_soal === 'pilihan_ganda'
                    ? 'Contoh: A'
                    : 'Jawaban singkat yang tepat...'
                }
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 bg-white"
              />
            )}
            {!formData.kunci_jawaban.trim() && <p className="text-xs text-red-500 mt-2"> Wajib diisi</p>}
          </div>

          {/* Pembahasan */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="bg-slate-400 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">+</span>
              <label className="text-sm font-bold text-slate-900">Pembahasan (Opsional)</label>
            </div>
            <textarea
              value={formData.pembahasan}
              onChange={(e) => setFormData({ ...formData, pembahasan: e.target.value })}
              rows={2}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 resize-none bg-white"
              placeholder="Penjelasan jawaban untuk siswa (ditampilkan setelah kuis selesai)..."
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-4 border-t border-slate-200">
            <Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1" size="lg">
              Batal
            </Button>
            <Button variant="primary" onClick={handleSaveQuestion} className="flex-1" size="lg">
              {editingQuestion ? ' Update Soal' : ' Simpan Soal Baru'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Hapus Soal"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Yakin ingin menghapus soal ini? Tindakan ini tidak dapat dibatalkan.
          </p>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)} className="flex-1">
              Batal
            </Button>
            <Button variant="primary" onClick={handleDeleteQuestion} className="flex-1 bg-red-600 hover:bg-red-700">
              Hapus
            </Button>
          </div>
        </div>
      </Modal>

      {/* Import Modal */}
      <Modal
        isOpen={importModalOpen}
        onClose={() => {
          setImportModalOpen(false);
          setSelectedFile(null);
          setSelectedQuizId('');
        }}
        title="Import Soal dari Excel/CSV"
        size="lg"
      >
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
              <Download className="w-5 h-5" />
              Panduan Import
            </h4>
            <ul className="text-sm text-blue-800 space-y-1 ml-5 list-disc">
              <li>Download template Excel terlebih dahulu</li>
              <li>Isi soal sesuai format template</li>
              <li>Simpan file dalam format .xlsx atau .csv</li>
              <li>Upload file dan pilih kuis tujuan</li>
              <li>Maksimal 100 soal per file</li>
            </ul>
            <Button
              variant="primary"
              size="sm"
              icon={Download}
              onClick={handleDownloadTemplate}
              className="mt-3"
            >
              Download Template Excel
            </Button>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Pilih Kuis Tujuan *
            </label>
            <select
              value={selectedQuizId}
              onChange={(e) => setSelectedQuizId(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              required
            >
              <option value="">-- Pilih Kuis --</option>
              {teacherQuizzes.map((quiz) => (
                <option key={quiz.id_kuis} value={quiz.id_kuis}>
                  {quiz.judul} ({quiz.nama_kelas})
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 mt-1">
              Pilih kuis yang akan ditambahkan soal dari file import
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Upload File Excel/CSV *
            </label>
            <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-purple-400 transition-colors">
              <Upload className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer text-purple-600 hover:text-purple-700 font-medium"
              >
                Klik untuk memilih file
              </label>
              <p className="text-xs text-slate-500 mt-2">
                Format: .xlsx, .xls, atau .csv (Maks. 5MB)
              </p>
              {selectedFile && (
                <div className="mt-3 text-sm font-medium text-green-600 flex items-center justify-center gap-2">
                  <FileQuestion className="w-5 h-5" />
                  {selectedFile.name}
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setImportModalOpen(false);
                setSelectedFile(null);
                setSelectedQuizId('');
              }}
              className="flex-1"
              disabled={importing}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              onClick={handleImportQuestions}
              className="flex-1"
              disabled={importing || !selectedFile || !selectedQuizId}
            >
              {importing ? 'Mengimport...' : 'Import Soal'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
