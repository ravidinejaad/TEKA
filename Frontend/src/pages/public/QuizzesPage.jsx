import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { quizAPI, classAPI } from '../../utils/api';
import QuizCard from '../../components/quiz/QuizCard';
import Button from '../../components/ui/Button';
import Loader from '../../components/ui/Loader';
import Badge from '../../components/ui/Badge';
import { BookOpen, Search, Filter, GraduationCap, Clock } from 'lucide-react';

export default function QuizzesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const [quizzes, setQuizzes] = useState([]);
  const [classes, setClasses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState(searchParams.get('classId') || 'all');

  useEffect(() => {
    fetchOpenQuizzes();
  }, []);

  const fetchOpenQuizzes = async () => {
    try {
      setLoading(true);
      const [quizRes, classRes] = await Promise.all([
        quizAPI.getOpen({ page: 1, limit: 100, include_all: true }),
        classAPI.getAll({ page: 1, limit: 100 }).catch(() => null),
      ]);

      const quizzesData = quizRes?.data?.quizzes || quizRes?.quizzes || [];
      const apiSummary = quizRes?.data?.summary || quizRes?.summary || null;
      const enrolledFromQuiz = quizRes?.data?.enrolled_classes || [];
      const enrolledFromClass = classRes?.data?.classes || classRes?.classes || [];

      const mergedClasses =
        enrolledFromClass.length > 0
          ? enrolledFromClass
          : enrolledFromQuiz.length > 0
          ? enrolledFromQuiz
          : Array.from(
              new Map(
                quizzesData
                  .filter((q) => q.id_kelas != null)
                  .map((q) => [q.id_kelas, { id_kelas: q.id_kelas, nama_kelas: q.nama_kelas }])
              ).values()
            );

      setQuizzes(quizzesData);
      setClasses(mergedClasses);
      setSummary(apiSummary);
    } catch (error) {
      console.error('Error fetching open quizzes:', error);
    } finally {
      setLoading(false);
    }
  };

  // Use quizzes directly
  const allQuizzes = quizzes;

  // Filter quizzes
  const filteredQuizzes = allQuizzes.filter((quiz) => {
    // Search filter
    const matchSearch = !search || 
      quiz.judul?.toLowerCase().includes(search.toLowerCase()) ||
      quiz.nama_kelas?.toLowerCase().includes(search.toLowerCase());
    
    // Class filter
    const matchClass = selectedClass === 'all' || String(quiz.id_kelas) === String(selectedClass);
    
    return matchSearch && matchClass;
  });

  // Accurate stats matching database & filter context
  const isQuizAvailable = (quiz) => {
    if (quiz.bisa_dikerjakan !== undefined) {
      return Boolean(quiz.bisa_dikerjakan);
    }
    if (quiz.status !== 'published') return false;
    const now = new Date();
    const startOk = !quiz.waktu_mulai || new Date(quiz.waktu_mulai) <= now;
    const endOk = !quiz.waktu_selesai || new Date(quiz.waktu_selesai) > now;
    const completed = Number(quiz.sudah_dikerjakan || 0);
    return startOk && endOk && (Boolean(quiz.bisa_coba_ulang) || completed === 0);
  };

  const totalQuizzes =
    selectedClass === 'all'
      ? (summary?.total_quizzes ?? allQuizzes.length)
      : filteredQuizzes.length;
  const availableQuizzes =
    selectedClass === 'all'
      ? (summary?.available_quizzes ?? allQuizzes.filter(isQuizAvailable).length)
      : filteredQuizzes.filter(isQuizAvailable).length;
  const totalClassesCount = summary?.total_classes ?? classes.length;

  if (loading) {
    return <div className="flex items-center justify-center py-12"><Loader text="Memuat daftar kuis..." /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          Jelajahi Kuis
        </h1>
        <p className="text-slate-600">
          Kuis yang tersedia dari kelas yang kamu ikuti
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totalQuizzes}</p>
              <p className="text-sm text-slate-600">Total Kuis</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
              <Clock className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{availableQuizzes}</p>
              <p className="text-sm text-slate-600">Kuis Tersedia</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{totalClassesCount}</p>
              <p className="text-sm text-slate-600">Kelas Diikuti</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kuis atau kelas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          {/* Class Filter */}
          <div className="sm:w-64 relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none bg-white"
            >
              <option value="all">Semua Kelas</option>
              {classes.map((cls) => (
                <option key={cls.id_kelas} value={cls.id_kelas}>
                  {cls.nama_kelas}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      {filteredQuizzes.length > 0 ? (
        <>
          <div className="text-sm text-slate-600">
            Ditemukan <span className="font-bold text-slate-900">{filteredQuizzes.length}</span> kuis
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredQuizzes.map((quiz) => (
              <QuizCard key={quiz.id_kuis} quiz={quiz} />
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
          <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">
            Tidak Ada Kuis Ditemukan
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            {search || selectedClass !== 'all' 
              ? 'Coba ubah filter pencarian atau pilih kelas lain.'
              : 'Belum ada kuis aktif saat ini dari kelas yang kamu ikuti. Hubungi guru untuk informasi lebih lanjut.'}
          </p>
          {(search || selectedClass !== 'all') && (
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                setSearch('');
                setSelectedClass('all');
              }}
            >
              Reset Filter
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
