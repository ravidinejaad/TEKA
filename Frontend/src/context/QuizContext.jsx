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

  const startQuiz = async (quizId, accessCode = null) => {
    setLoading(true);
    try {
      const payload = { id_kuis: quizId };
      if (accessCode) {
        payload.kode_akses = accessCode;
      }
      
      const res = await quizAPI.startAttempt(payload);
      const attemptData = res?.data || res;
      if (!attemptData?.id_percobaan) {
        throw new Error(res?.message || 'Gagal memulai kuis. Respons tidak valid dari server.');
      }
      
      let questions = attemptData.questions || attemptData.soal || [];
      
      // Shuffle questions if randomization is enabled (do it once on client side)
      if (attemptData.acak_soal === 1 || attemptData.acak_soal === true) {
        console.log('Shuffling questions on client...');
        questions = shuffleArray(questions);
      }
      
      // Shuffle options if randomization is enabled
      if (attemptData.acak_opsi === 1 || attemptData.acak_opsi === true) {
        console.log('Shuffling options on client...');
        questions = questions.map(q => {
          if (q.options && q.options.length > 1) {
            return { ...q, options: shuffleArray(q.options) };
          }
          return q;
        });
      }
      
      setAttempt(attemptData);
      setQuestions(questions);
      setCurrentIndex(0);
      setAnswers({});
      setFlagged([]);
      
      // Save to localStorage including shuffled questions order
      storage.set(STORAGE_KEYS.QUIZ_STATE, {
        id_percobaan: attemptData.id_percobaan,
        id_kuis: attemptData.id_kuis,
        waktu_mulai: attemptData.waktu_mulai,
        waktu_batas: attemptData.waktu_batas,
        durasi_menit: attemptData.durasi_menit,
        status: attemptData.status || 'ongoing',
        questions: questions // Store shuffled questions
      });
      
      return attemptData;
    } finally {
      setLoading(false);
    }
  };

  // Fisher-Yates shuffle algorithm (client-side)
  const shuffleArray = (array) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  const loadAttempt = async (attemptId) => {
    setLoading(true);
    try {
      // First, check if we have shuffled questions in localStorage
      const savedState = storage.get(STORAGE_KEYS.QUIZ_STATE, null);
      if (savedState && String(savedState.id_percobaan) === String(attemptId) && savedState.questions) {
        console.log('Loading shuffled questions from localStorage');
        setQuestions(savedState.questions);
        setAttempt(savedState);
        
        // Still fetch from backend to get latest answers
        const res = await quizAPI.getAttempt(attemptId);
        const data = res?.data || res;
        if (!data?.id_percobaan) {
          throw new Error('Sesi kuis tidak valid atau sudah berakhir.');
        }
        
        // Load saved answers from backend
        const savedAnswers = {};
        const backendQuestions = data.questions || data.soal || [];
        backendQuestions.forEach((q) => {
          if (q.student_answer !== null && q.student_answer !== undefined) {
            savedAnswers[q.id_soal] = q.student_answer;
          }
        });
        setAnswers(savedAnswers);
        
        return data;
      }
      
      // If no localStorage, fetch from backend
      const res = await quizAPI.getAttempt(attemptId);
      const data = res?.data || res;
      if (!data?.id_percobaan) {
        throw new Error('Sesi kuis tidak valid atau sudah berakhir.');
      }
      setAttempt(data);
      
      // Load questions from backend
      const questions = data.questions || data.soal || [];
      setQuestions(questions);
      
      // Load saved answers from backend (for continue/resume attempt)
      const savedAnswers = {};
      questions.forEach((q) => {
        if (q.student_answer !== null && q.student_answer !== undefined) {
          savedAnswers[q.id_soal] = q.student_answer;
        }
      });
      setAnswers(savedAnswers);
      
      // Save to localStorage including questions
      storage.set(STORAGE_KEYS.QUIZ_STATE, {
        id_percobaan: data.id_percobaan,
        id_kuis: data.id_kuis,
        waktu_mulai: data.waktu_mulai,
        waktu_batas: data.waktu_batas,
        durasi_menit: data.durasi_menit,
        status: data.status,
        questions: questions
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

  const submitQuiz = async (violationFlag = false) => {
    if (!attempt?.id_percobaan) return null;
    setSubmitting(true);
    try {
      const payload = violationFlag ? { pelanggaran: true } : {};
      const res = await quizAPI.submitAttempt(attempt.id_percobaan, payload);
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

