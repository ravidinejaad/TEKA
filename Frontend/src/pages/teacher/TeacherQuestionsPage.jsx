import React, { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import { questionAPI, teacherAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import Loader from '../../components/ui/Loader';
import { toast } from '../../components/ui/Toast';
import { Plus, Edit, Trash2, FileQuestion, Search, Upload, Download } from 'lucide-react';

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
  });

  const { data: questionsData, loading, refetch } = useApi(
    () => questionAPI.getAll({ page: 1, limit: 100, search, jenis_soal: filterType !== 'all' ? filterType : undefined }),
    [search, filterType]
  );

  const questions = questionsData?.data?.questions || questionsData?.questions || [];

  const handleOpenModal = (question = null) => {
    if (question) {
      setEditingQuestion(question);
      setFormData({
        pertanyaan: question.pertanyaan,
        jenis_soal: question.jenis_soal,
        kunci_jawaban: question.kunci_jawaban,
        pembahasan: question.pembahasan || '',
        options: question.options?.length > 0 
          ? question.options.map(opt => opt.teks_opsi)
          : ['', '', '', ''],
      });
    } else {
      setEditingQuestion(null);
      setFormData({
        pertanyaan: '',
        jenis_soal: 'pilihan_ganda',
        kunci_jawaban: '',
        pembahasan: '',
        options: ['', '', '', ''],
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

    const payload = {
      pertanyaan: formData.pertanyaan,
      jenis_soal: formData.jenis_soal,
      kunci_jawaban: formData.kunci_jawaban,
      pembahasan: formData.pembahasan,
    };

    if (formData.jenis_soal === 'pilihan_ganda') {
      const validOptions = formData.options.filter(opt => opt.trim());
      if (validOptions.length < 2) {
        toast.error('Minimal 2 opsi pilihan ganda');
        return;
      }
      payload.options = validOptions;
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
      benar_salah: 'Benar/Salah',
      isian_singkat: 'Isian Singkat',
    };
    return labels[type] || type;
  };

  const getTypeColor = (type) => {
    const colors = {
      pilihan_ganda: 'primary',
      benar_salah: 'success',
      isian_singkat: 'warning',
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
            <option value="benar_salah">Benar/Salah</option>
            <option value="isian_singkat">Isian Singkat</option>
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
                  
                  {q.jenis_soal === 'pilihan_ganda' && q.options && (
                    <div className="mt-3 space-y-1">
                      {q.options.map((opt, idx) => (
                        <div key={opt.id_opsi} className="text-sm text-slate-600 flex items-center gap-2">
                          <span className="font-semibold text-slate-400">{opt.label_opsi}.</span>
                          <span>{opt.teks_opsi}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className="mt-3 text-sm">
                    <span className="text-slate-500">Jawaban: </span>
                    <span className="font-semibold text-emerald-600">{q.kunci_jawaban}</span>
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
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Jenis Soal</label>
            <select
              value={formData.jenis_soal}
              onChange={(e) => setFormData({ ...formData, jenis_soal: e.target.value })}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
            >
              <option value="pilihan_ganda">Pilihan Ganda</option>
              <option value="benar_salah">Benar/Salah</option>
              <option value="isian_singkat">Isian Singkat</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Pertanyaan *</label>
            <textarea
              value={formData.pertanyaan}
              onChange={(e) => setFormData({ ...formData, pertanyaan: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              placeholder="Tulis pertanyaan..."
            />
          </div>

          {formData.jenis_soal === 'pilihan_ganda' && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Pilihan Jawaban</label>
              {formData.options.map((opt, idx) => (
                <input
                  key={idx}
                  type="text"
                  value={opt}
                  onChange={(e) => {
                    const newOptions = [...formData.options];
                    newOptions[idx] = e.target.value;
                    setFormData({ ...formData, options: newOptions });
                  }}
                  placeholder={`Opsi ${String.fromCharCode(65 + idx)}`}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 mb-2"
                />
              ))}
              <button
                onClick={() => setFormData({ ...formData, options: [...formData.options, ''] })}
                className="text-sm text-purple-600 hover:underline"
              >
                + Tambah Opsi
              </button>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Kunci Jawaban *</label>
            {formData.jenis_soal === 'benar_salah' ? (
              <select
                value={formData.kunci_jawaban}
                onChange={(e) => setFormData({ ...formData, kunci_jawaban: e.target.value })}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="">Pilih...</option>
                <option value="Benar">Benar</option>
                <option value="Salah">Salah</option>
              </select>
            ) : (
              <input
                type="text"
                value={formData.kunci_jawaban}
                onChange={(e) => setFormData({ ...formData, kunci_jawaban: e.target.value })}
                placeholder={formData.jenis_soal === 'pilihan_ganda' ? 'Contoh: A' : 'Tulis jawaban...'}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Pembahasan (Opsional)</label>
            <textarea
              value={formData.pembahasan}
              onChange={(e) => setFormData({ ...formData, pembahasan: e.target.value })}
              rows={2}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              placeholder="Penjelasan jawaban..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1">
              Batal
            </Button>
            <Button variant="primary" onClick={handleSaveQuestion} className="flex-1">
              {editingQuestion ? 'Update' : 'Simpan'}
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
