import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { quizAPI } from '../utils/api';
import { STORAGE_KEYS } from '../utils/constants';
import { storage } from '../utils/storage';

const QuizContext = createContext(null);

export function QuizProvider({ children }) {
  const savedState = storage.get(STORAGE_KEYS.QUIZ_STATE, null);
  const [attempt, setAttempt] = useState(savedState);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const timerRef = useRef(null);

  // Auto-load questions when attempt is restored from localStorage
  useEffect(() => {
    if (attempt?.id_percobaan && questions.length === 0) {
      loadAttempt(attempt.id_percobaan).catch((err) => {
        console.error('Failed to reload attempt on mount:', err);
      });
    }
  }, []);

  // Restore or manage countdown timer
  useEffect(() => {
    if (attempt?.waktu_batas) {
      const calculateRemaining = () => {
        const end = new Date(attempt.waktu_batas).getTime();
        const now = new Date().getTime();
        return Math.max(0, Math.floor((end - now) / 1000));
      };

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
  }, [attempt?.waktu_batas]);

  const startQuiz = async (quizId) => {
    setLoading(true);
    try {
      const res = await quizAPI.startAttempt(quizId);
      // Backend may return { data: {...} } or { success, data } or the object directly
      const attemptData = res?.data || res;
      if (!attemptData?.id_percobaan) {
        throw new Error(res?.message || 'Gagal memulai kuis. Respons tidak valid dari server.');
      }
      setAttempt(attemptData);
      setQuestions(attemptData.questions || attemptData.soal || []);
      setCurrentIndex(0);
      setAnswers({});
      setFlagged([]);
      // Save only attempt info to localStorage, NOT questions (fetch from DB on page load)
      storage.set(STORAGE_KEYS.QUIZ_STATE, {
        id_percobaan: attemptData.id_percobaan,
        id_kuis: attemptData.id_kuis,
        waktu_mulai: attemptData.waktu_mulai,
        waktu_batas: attemptData.waktu_batas,
        durasi_menit: attemptData.durasi_menit,
        status: attemptData.status || 'ongoing'
      });
      return attemptData;
    } finally {
      setLoading(false);
    }
  };

  const loadAttempt = async (attemptId) => {
    setLoading(true);
    try {
      const res = await quizAPI.getAttempt(attemptId);
      const data = res?.data || res;
      if (!data?.id_percobaan) {
        throw new Error('Sesi kuis tidak valid atau sudah berakhir.');
      }
      setAttempt(data);
      // Always load questions from backend, not from localStorage
      setQuestions(data.questions || data.soal || []);
      // Save only attempt info to localStorage, NOT questions
      storage.set(STORAGE_KEYS.QUIZ_STATE, {
        id_percobaan: data.id_percobaan,
        id_kuis: data.id_kuis,
        waktu_mulai: data.waktu_mulai,
        waktu_batas: data.waktu_batas,
        durasi_menit: data.durasi_menit,
        status: data.status
      });
      return data;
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

  const submitQuiz = async () => {
    if (!attempt?.id_percobaan) return null;
    setSubmitting(true);
    try {
      const res = await quizAPI.submitAttempt(attempt.id_percobaan);
      storage.remove(STORAGE_KEYS.QUIZ_STATE);
      setAttempt(null);
      return res?.data;
    } finally {
      setSubmitting(false);
    }
  };

  const resetQuizState = () => {
    storage.remove(STORAGE_KEYS.QUIZ_STATE);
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
    resetQuizState,
  };

  return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
}

export function useQuiz() {
  const context = useContext(QuizContext);
  if (!context) {
    throw new Error('useQuiz must be used within a QuizProvider');
  }
  return context;
}

