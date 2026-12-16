import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { quizAPI } from '../utils/api';
import { storage } from '../utils/storage';

const QuizContext = createContext(null);

export function QuizProvider({ children }) {
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const timerRef = useRef(null);

  // Purge any legacy cached quiz data from localStorage on mount
  useEffect(() => {
    storage.remove('teka_active_quiz');
  }, []);

  // Compute client-side deadline timestamp anchored to server remaining_seconds when available
  const resolveDeadlineMs = (data) => {
    if (typeof data?.remaining_seconds === 'number') {
      return Date.now() + Math.max(0, data.remaining_seconds) * 1000;
    }
    if (data?.client_deadline) {
      return Number(data.client_deadline);
    }
    if (data?.waktu_batas) {
      return new Date(data.waktu_batas).getTime();
    }
    return 0;
  };

  // Manage countdown timer
  useEffect(() => {
    const deadlineMs = resolveDeadlineMs(attempt);
    if (deadlineMs > 0) {
      const calculateRemaining = () => Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));

      setTimeLeft(calculateRemaining());

      timerRef.current = setInterval(() => {
        const rem = calculateRemaining();
        setTimeLeft(rem);
        if (rem <= 0) {
          clearInterval(timerRef.current);
          handleAutoSubmit();
        }
      }, 1000);

      return () => clearInterval(timerRef.current);
    }
  }, [attempt?.id_percobaan, attempt?.waktu_batas, attempt?.client_deadline]);

  // Fisher-Yates shuffle algorithm (fallback when server did not shuffle)
  const shuffleArray = (array) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  const applyClientFallbackShuffle = (rawQuestions, data) => {
    if (data?.server_shuffled) return rawQuestions;

    let result = [...rawQuestions];
    if (data?.acak_soal === 1 || data?.acak_soal === true) {
      result = shuffleArray(result);
    }
    if (data?.acak_opsi === 1 || data?.acak_opsi === true) {
      result = result.map((q) => {
        if (
          q.options &&
          q.options.length > 1 &&
          (q.jenis_soal === 'pilihan_ganda' || q.jenis_soal === 'pilihan_ganda_multiple')
        ) {
          return { ...q, options: shuffleArray(q.options) };
        }
        return q;
      });
    }
    return result;
  };

  const startQuiz = async (quizId, accessCode = null) => {
    setLoading(true);
    try {
      storage.remove('teka_active_quiz');
      const payload = { id_kuis: quizId };
      if (accessCode) {
        payload.kode_akses = accessCode;
      }

      const res = await quizAPI.startAttempt(payload);
      const attemptData = res?.data || res;
      if (!attemptData?.id_percobaan) {
        throw new Error(res?.message || 'Gagal memulai kuis. Respons tidak valid dari server.');
      }

      const rawQuestions = attemptData.questions || attemptData.soal || [];
      const loadedQuestions = applyClientFallbackShuffle(rawQuestions, attemptData);

      // Restore any saved answers from backend (for resumed attempts)
      const savedAnswers = {};
      rawQuestions.forEach((q) => {
        if (q.student_answer !== null && q.student_answer !== undefined && q.student_answer !== '') {
          savedAnswers[q.id_soal] = q.student_answer;
        }
      });

      const clientDeadline = resolveDeadlineMs(attemptData);
      const normalizedAttempt = {
        ...attemptData,
        batas_keluar:
          attemptData.batas_keluar === null
            ? null
            : attemptData.batas_keluar !== undefined
              ? Number(attemptData.batas_keluar)
              : 3,
        jumlah_keluar: Number(attemptData.jumlah_keluar || 0),
        client_deadline: clientDeadline,
      };

      setAttempt(normalizedAttempt);
      setQuestions(loadedQuestions);
      setCurrentIndex(0);
      setAnswers(savedAnswers);
      setFlagged([]);

      return normalizedAttempt;
    } finally {
      setLoading(false);
    }
  };

  const loadAttempt = async (attemptId) => {
    setLoading(true);
    try {
      storage.remove('teka_active_quiz');
      const res = await quizAPI.getAttempt(attemptId);
      const data = res?.data || res;
      if (!data?.id_percobaan) {
        throw new Error('Sesi kuis tidak valid atau sudah berakhir.');
      }

      const backendQuestions = data.questions || data.soal || [];
      const activeQuestions = applyClientFallbackShuffle(backendQuestions, data);

      const savedAnswers = {};
      backendQuestions.forEach((q) => {
        if (q.student_answer !== null && q.student_answer !== undefined && q.student_answer !== '') {
          savedAnswers[q.id_soal] = q.student_answer;
        }
      });

      const clientDeadline = resolveDeadlineMs(data);
      const normalizedAttempt = {
        ...data,
        batas_keluar:
          data.batas_keluar === null
            ? null
            : data.batas_keluar !== undefined
              ? Number(data.batas_keluar)
              : 3,
        jumlah_keluar: Number(data.jumlah_keluar || 0),
        client_deadline: clientDeadline,
      };

      setQuestions(activeQuestions);
      setAttempt(normalizedAttempt);
      setAnswers(savedAnswers);

      return normalizedAttempt;
    } finally {
      setLoading(false);
    }
  };

  const selectAnswer = async (questionId, value) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));

    if (attempt?.id_percobaan) {
      try {
        await quizAPI.saveAnswer(attempt.id_percobaan, {
          id_soal: questionId,
          jawaban: value,
        });
      } catch (err) {
        console.warn('Failed to auto-save answer:', err);
      }
    }
  };

  const toggleFlag = (questionId) => {
    setFlagged((prev) =>
      prev.includes(questionId) ? prev.filter((id) => id !== questionId) : [...prev, questionId]
    );
  };

  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const prevQuestion = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const jumpToQuestion = (index) => {
    if (index >= 0 && index < questions.length) {
      setCurrentIndex(index);
    }
  };

  const handleAutoSubmit = async () => {
    if (attempt?.id_percobaan && !submitting) {
      await submitQuiz();
    }
  };

  const submitQuiz = async (violationFlag = false) => {
    if (!attempt?.id_percobaan) return null;
    setSubmitting(true);
    try {
      const payload = violationFlag ? { pelanggaran: true } : {};
      const res = await quizAPI.submitAttempt(attempt.id_percobaan, payload);
      setAttempt(null);
      return res?.data;
    } finally {
      setSubmitting(false);
    }
  };

  const updateAttemptExitCount = (jumlahKeluar) => {
    setAttempt((prev) => (prev ? { ...prev, jumlah_keluar: Number(jumlahKeluar || 0) } : prev));
  };

  const resetQuizState = () => {
    if (attempt?.id_percobaan) {
      storage.remove('teka_active_quiz');
    }
    setAttempt(null);
    setQuestions([]);
    setAnswers({});
    setFlagged([]);
    setCurrentIndex(0);
    setTimeLeft(0);
  };

  const value = {
    attempt,
    questions,
    currentIndex,
    currentQuestion: questions[currentIndex] || null,
    answers,
    flagged,
    timeLeft,
    loading,
    submitting,
    startQuiz,
    loadAttempt,
    selectAnswer,
    toggleFlag,
    nextQuestion,
    prevQuestion,
    jumpToQuestion,
    submitQuiz,
    updateAttemptExitCount,
    resetQuizState,
  };

  return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
}

export function useQuiz() {
  const context = useContext(QuizContext);
  if (!context) {
    throw new Error('useQuiz must be used within an AuthProvider');
  }
  return context;
}
