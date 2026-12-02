import React, { useState } from 'react';
import { BookOpen, Plus, Trash2, Edit2, Search, CheckCircle, XCircle, Lock, Unlock } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { teacherAPI, quizAPI, classAPI } from '../../utils/api';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import { toast } from '../../components/ui/Toast';

export default function TeacherQuizzesPage() {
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
    : Array.isArray(quizzesData?.data)
      ? quizzesData.data
      : [];

  const classes = Array.isArray(classesData)
    ? classesData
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
      await quizAPI.update(selectedQuiz.id || selectedQuiz.id_kuis, formData);
      toast.success('Kuis berhasil diupdate');
      setShowEditModal(false);
      setSelectedQuiz(null);
      refetch();
    } catch (error) {
      console.error('Update quiz error:', error);
      toast.error(error.message || 'Gagal mengupdate kuis');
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

  const handlePublishQuiz = async (quiz) => {
    try {
      await quizAPI.publish(quiz.id || quiz.id_kuis);
      toast.success('Kuis berhasil dipublish!');
      refetch();
    } catch (error) {
      console.error('Publish quiz error:', error);
      toast.error(error.message || 'Gagal mempublish kuis');
    }
  };

  const handleCloseQuiz = async (quiz) => {
    if (!window.confirm(`Yakin ingin menutup kuis "${quiz.judul || quiz.title}"?`)) {
      return;
    }

    try {
      await quizAPI.close(quiz.id || quiz.id_kuis);
      toast.success('Kuis berhasil ditutup');
      refetch();
    } catch (error) {
      console.error('Close quiz error:', error);
      toast.error(error.message || 'Gagal menutup kuis');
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
      await quizAPI.create(formData);
      toast.success('Kuis berhasil dibuat');
      setShowCreateModal(false);
      refetch();
    } catch (error) {
      toast.error(error.message || 'Gagal membuat kuis');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateQuiz = async (e) => {
    e.preventDefault();
    if (!formData.judul.trim()) {
      toast.error('Judul kuis wajib diisi');
      return;
    }

    setSubmitting(true);
