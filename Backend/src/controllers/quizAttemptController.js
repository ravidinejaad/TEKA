import { query, queryOne, transaction } from '../database/connection.js';
import { compareAnswers, normalizeString } from '../utils/stringUtils.js';
import { notifyQuizCompleted } from '../utils/notificationHelper.js';

// Shared helper to load quiz questions with options and optional student answers
async function loadAttemptQuestions(quizId, attemptId = null) {
  const questions = await query(
    `SELECT qq.id_kuis_soal, qq.id_soal, qq.bobot, qq.urutan, q.pertanyaan, q.jenis_soal
     FROM quiz_questions qq
     JOIN questions q ON qq.id_soal = q.id_soal
     WHERE qq.id_kuis = ?
     ORDER BY qq.urutan`,
    [quizId]
  );

  const answersMap = new Map();
  if (attemptId) {
    const savedAnswers = await query(
      'SELECT id_soal, jawaban FROM quiz_answers WHERE id_percobaan = ?',
      [attemptId]
    );
    for (const ans of savedAnswers) {
      answersMap.set(ans.id_soal, ans.jawaban);
    }
  }

  const result = [];
  for (const q of questions) {
    let options = [];
    if (
      q.jenis_soal === 'pilihan_ganda' ||
      q.jenis_soal === 'pilihan_ganda_multiple' ||
      q.jenis_soal === 'benar_salah'
    ) {
      options = await query(
        'SELECT id_opsi, label_opsi, teks_opsi FROM question_options WHERE id_soal = ? ORDER BY urutan',
        [q.id_soal]
      );
      if ((!options || options.length === 0) && q.jenis_soal === 'benar_salah') {
        options = [
          { id_opsi: 1, label_opsi: 'A', teks_opsi: 'Benar', urutan: 1 },
          { id_opsi: 2, label_opsi: 'B', teks_opsi: 'Salah', urutan: 2 }
        ];
      }
    }

    result.push({
      ...q,
      options: options || [],
      ...(attemptId ? { student_answer: answersMap.has(q.id_soal) ? answersMap.get(q.id_soal) : null } : {})
    });
  }

  return result;
}

// Fisher-Yates shuffle algorithm
function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Start quiz attempt
export async function startQuizAttempt(req, res) {
  try {
    const userId = req.user.id_user;
    const { id_kuis, kode_akses } = req.body;

    // Get quiz details
    const quiz = await queryOne(
      'SELECT id_kuis, id_kelas, durasi_menit, waktu_mulai, waktu_selesai, status, bisa_coba_ulang, memerlukan_kode, kode_akses, acak_soal, acak_opsi, batas_keluar FROM quizzes WHERE id_kuis = ?',
      [id_kuis]
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null
      });
    }

    // Check if quiz is published
    if (quiz.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: 'Kuis belum dipublikasikan atau sudah ditutup',
        data: null
      });
    }

    // Check if student is member of class
    const isMember = await queryOne(
      'SELECT id_anggota FROM class_members WHERE id_kelas = ? AND id_user = ?',
      [quiz.id_kelas, userId]
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'Anda bukan anggota kelas ini',
        data: null
      });
    }

    // Check if quiz is within time window
    const now = new Date();
    const startTime = quiz.waktu_mulai ? new Date(quiz.waktu_mulai) : null;
    const endTime = quiz.waktu_selesai ? new Date(quiz.waktu_selesai) : null;

    if (startTime && now < startTime) {
      return res.status(400).json({
        success: false,
        message: 'Kuis belum dimulai',
        data: null
      });
    }

    if (endTime && now > endTime) {
      return res.status(400).json({
        success: false,
        message: 'Kuis sudah berakhir',
        data: null
      });
    }

    // Check for existing ongoing attempt FIRST (resume with saved answers & server-ticking timer)
    const existingAttempt = await queryOne(
      'SELECT id_percobaan, waktu_mulai, waktu_batas, jumlah_keluar FROM quiz_attempts WHERE id_kuis = ? AND id_user = ? AND status = ? ORDER BY waktu_mulai DESC LIMIT 1',
      [id_kuis, userId, 'ongoing']
    );

    const normalizedBatasKeluar =
      quiz.batas_keluar === null || quiz.batas_keluar === undefined
        ? null
        : Number(quiz.batas_keluar);

    if (existingAttempt) {
      const deadline = new Date(existingAttempt.waktu_batas);
      if (now >= deadline) {
        await query(
          'UPDATE quiz_attempts SET status = ?, waktu_kirim = ? WHERE id_percobaan = ?',
          ['submitted', deadline, existingAttempt.id_percobaan]
        );
        await gradeQuiz(existingAttempt.id_percobaan);
        notifyQuizCompleted(existingAttempt.id_percobaan).catch(() => { });

        if (!quiz.bisa_coba_ulang) {
          return res.status(400).json({
            success: false,
            message: 'Waktu pengerjaan Anda sebelumnya telah habis dan jawaban sudah dikirim otomatis.',
            data: { expired_attempt_id: existingAttempt.id_percobaan }
          });
        }
      } else {
        const questionsWithOptions = await loadAttemptQuestions(id_kuis, existingAttempt.id_percobaan);
        const remainingSeconds = Math.max(0, Math.floor((deadline.getTime() - now.getTime()) / 1000));

        return res.status(200).json({
          success: true,
          message: 'Melanjutkan percobaan sebelumnya',
          data: {
            id_percobaan: existingAttempt.id_percobaan,
            id_kuis: quiz.id_kuis,
            waktu_mulai: existingAttempt.waktu_mulai,
            waktu_batas: existingAttempt.waktu_batas,
            remaining_seconds: remainingSeconds,
            durasi_menit: quiz.durasi_menit,
            jumlah_soal: questionsWithOptions.length,
            acak_soal: quiz.acak_soal,
            acak_opsi: quiz.acak_opsi,
            batas_keluar: normalizedBatasKeluar,
            jumlah_keluar: Number(existingAttempt.jumlah_keluar || 0),
            resumed: true,
            questions: questionsWithOptions
          }
        });
      }
    }

    // Check access code if required (only for brand-new attempts)
    if (quiz.memerlukan_kode) {
      if (!kode_akses) {
        return res.status(400).json({
          success: false,
          message: 'Kode akses diperlukan untuk memulai kuis ini',
          data: null
        });
      }

      if (kode_akses.toUpperCase() !== String(quiz.kode_akses || '').toUpperCase()) {
        return res.status(403).json({
          success: false,
          message: 'Kode akses salah. Silakan coba lagi.',
          data: null
        });
      }
    }

    // Check retry policy if not allowed to retry
    if (!quiz.bisa_coba_ulang) {
      const completedAttempt = await queryOne(
        'SELECT id_percobaan FROM quiz_attempts WHERE id_kuis = ? AND id_user = ? AND status IN (?, ?)',
        [id_kuis, userId, 'submitted', 'graded']
      );

      if (completedAttempt) {
        return res.status(400).json({
          success: false,
          message: 'Anda sudah menyelesaikan kuis ini dan tidak bisa mengulang',
          data: null
        });
      }
    }

    // Create new attempt (keep old attempts for history)
    const waktuBatas = new Date(now.getTime() + quiz.durasi_menit * 60000);

    const result = await query(
      'INSERT INTO quiz_attempts (id_kuis, id_user, waktu_mulai, waktu_batas, status) VALUES (?, ?, ?, ?, ?)',
      [id_kuis, userId, now, waktuBatas, 'ongoing']
    );

    const attemptId = result.insertId;
    const questionsWithOptions = await loadAttemptQuestions(id_kuis);

    res.status(201).json({
      success: true,
      message: 'Kuis dimulai',
      data: {
        id_percobaan: attemptId,
        id_kuis: quiz.id_kuis,
        waktu_mulai: now,
        waktu_batas: waktuBatas,
        remaining_seconds: Math.max(0, Math.floor((waktuBatas.getTime() - now.getTime()) / 1000)),
        durasi_menit: quiz.durasi_menit,
        jumlah_soal: questionsWithOptions.length,
        acak_soal: quiz.acak_soal,
        acak_opsi: quiz.acak_opsi,
        batas_keluar: normalizedBatasKeluar,
        jumlah_keluar: 0,
        resumed: false,
        questions: questionsWithOptions
      }
    });
  } catch (error) {
    console.error('Start quiz attempt error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat memulai kuis',
      data: null
    });
  }
}

// Get current attempt
export async function getCurrentAttempt(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id_user;

    // Get attempt
    const attempt = await queryOne(
      'SELECT id_percobaan, id_kuis, waktu_mulai, waktu_batas, waktu_kirim, status, skor, jumlah_keluar FROM quiz_attempts WHERE id_percobaan = ? AND id_user = ?',
      [id, userId]
    );

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: 'Percobaan tidak ditemukan',
        data: null
      });
    }

    if (attempt.status === 'submitted' || attempt.status === 'graded') {
      return res.status(400).json({
        success: false,
        message: 'Percobaan sudah selesai',
        data: null
      });
    }

    const now = new Date();
    const deadline = new Date(attempt.waktu_batas);
    if (now >= deadline) {
      await query(
        'UPDATE quiz_attempts SET status = ?, waktu_kirim = ? WHERE id_percobaan = ?',
        ['submitted', deadline, id]
      );
      await gradeQuiz(id);
      notifyQuizCompleted(id).catch(() => { });
      return res.status(400).json({
        success: false,
        message: 'Waktu pengerjaan telah habis dan kuis otomatis dikirim',
        data: { expired: true, id_percobaan: attempt.id_percobaan }
      });
    }

    // Get quiz
    const quiz = await queryOne(
      'SELECT id_kuis, durasi_menit, acak_soal, acak_opsi, batas_keluar FROM quizzes WHERE id_kuis = ?',
      [attempt.id_kuis]
    );

    const questionsWithData = await loadAttemptQuestions(attempt.id_kuis, id);
    const remainingSeconds = Math.max(0, Math.floor((deadline.getTime() - now.getTime()) / 1000));

    const normalizedBatasKeluar =
      quiz.batas_keluar === null || quiz.batas_keluar === undefined
        ? null
        : Number(quiz.batas_keluar);

    res.json({
      success: true,
      message: 'Data percobaan berhasil diambil',
      data: {
        id_percobaan: attempt.id_percobaan,
        id_kuis: attempt.id_kuis,
        waktu_mulai: attempt.waktu_mulai,
        waktu_batas: attempt.waktu_batas,
        remaining_seconds: remainingSeconds,
        durasi_menit: quiz.durasi_menit,
        acak_soal: quiz.acak_soal,
        acak_opsi: quiz.acak_opsi,
        batas_keluar: normalizedBatasKeluar,
        jumlah_keluar: Number(attempt.jumlah_keluar || 0),
        status: attempt.status,
        questions: questionsWithData
      }
    });
  } catch (error) {
    console.error('Get current attempt error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil data percobaan',
      data: null
    });
  }
}

// Auto-save answer
export async function saveAnswer(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id_user;
    const { id_soal, jawaban } = req.body;

    // Check attempt ownership and status
    const attempt = await queryOne(
      'SELECT id_percobaan, status FROM quiz_attempts WHERE id_percobaan = ? AND id_user = ?',
      [id, userId]
    );

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: 'Percobaan tidak ditemukan',
        data: null
      });
    }

    if (attempt.status !== 'ongoing') {
      return res.status(400).json({
        success: false,
        message: 'Percobaan sudah selesai',
        data: null
      });
    }

    // Check if answer already exists
    const existingAnswer = await queryOne(
      'SELECT id_jawaban FROM quiz_answers WHERE id_percobaan = ? AND id_soal = ?',
      [id, id_soal]
    );

    if (existingAnswer) {
      // Update existing answer
      await query(
        'UPDATE quiz_answers SET jawaban = ? WHERE id_percobaan = ? AND id_soal = ?',
        [jawaban, id, id_soal]
      );
    } else {
      // Insert new answer
      await query(
        'INSERT INTO quiz_answers (id_percobaan, id_soal, jawaban) VALUES (?, ?, ?)',
        [id, id_soal, jawaban]
      );
    }

    res.json({
      success: true,
      message: 'Jawaban berhasil disimpan',
      data: null
    });
  } catch (error) {
    console.error('Save answer error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menyimpan jawaban',
      data: null
    });
  }
}

// Submit quiz
export async function submitQuiz(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id_user;
    const { pelanggaran } = req.body; // Get violation flag from request

    // Get attempt
    const attempt = await queryOne(
      'SELECT id_percobaan, id_kuis, waktu_mulai, waktu_batas, status FROM quiz_attempts WHERE id_percobaan = ? AND id_user = ?',
      [id, userId]
    );

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: 'Percobaan tidak ditemukan',
        data: null
      });
    }

    if (attempt.status !== 'ongoing') {
      return res.status(400).json({
        success: false,
        message: 'Percobaan sudah selesai',
        data: null
      });
    }

    // Check if time is up
    const now = new Date();
    if (now > new Date(attempt.waktu_batas)) {
      // Auto-submit due to timeout
      await query(
        'UPDATE quiz_attempts SET status = ?, waktu_kirim = ?, pelanggaran = ? WHERE id_percobaan = ?',
        ['submitted', now, pelanggaran ? true : false, id]
      );
    } else {
      // Manual submit
      await query(
        'UPDATE quiz_attempts SET status = ?, waktu_kirim = ?, pelanggaran = ? WHERE id_percobaan = ?',
        ['submitted', now, pelanggaran ? true : false, id]
      );
    }

    // Grade the quiz (if violation, force score to 0)
    if (pelanggaran) {
      await query(
        'UPDATE quiz_attempts SET skor = 0, status = ? WHERE id_percobaan = ?',
        ['graded', id]
      );
      await query(
        'UPDATE quiz_answers SET is_benar = false, poin = 0 WHERE id_percobaan = ?',
        [id]
      );
    } else {
      await gradeQuiz(id);
    }

    // Notify class teacher that student submitted quiz
    notifyQuizCompleted(id).catch(() => { });

    // Get results
    const result = await getQuizResult(id);

    res.json({
      success: true,
      message: pelanggaran ? 'Kuis disubmit dengan pelanggaran' : 'Kuis berhasil disubmit',
      data: result
    });
  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengirim kuis',
      data: null
    });
  }
}

// Grade quiz helper (defers final score & grading status if quiz has essay questions)
async function gradeQuiz(attemptId) {
  try {
    const questions = await query(
      `SELECT qq.id_soal, qq.bobot, q.jenis_soal, q.kunci_jawaban
       FROM quiz_questions qq
       JOIN questions q ON q.id_soal = qq.id_soal
       WHERE qq.id_kuis = (SELECT id_kuis FROM quiz_attempts WHERE id_percobaan = ?)`,
      [attemptId]
    );

    const hasEssay = questions.some(
      (q) => q.jenis_soal === 'essai' || q.jenis_soal === 'isian_singkat'
    );

    let totalScore = 0;
    let totalWeight = 0;

    for (const question of questions) {
      const baseWeight = parseFloat(question.bobot) || 1;
      totalWeight += baseWeight;

      const studentAnswer = await queryOne(
        'SELECT id_jawaban, jawaban FROM quiz_answers WHERE id_percobaan = ? AND id_soal = ?',
        [attemptId, question.id_soal]
      );

      const isEssayQuestion =
        question.jenis_soal === 'essai' || question.jenis_soal === 'isian_singkat';

      if (isEssayQuestion) {
        // Essay must be reviewed and graded manually by teacher
        if (studentAnswer) {
          await query(
            'UPDATE quiz_answers SET is_benar = NULL, poin = 0 WHERE id_jawaban = ?',
            [studentAnswer.id_jawaban]
          );
        }
        continue;
      }

      let isCorrect = false;
      let poin = 0;

      if (studentAnswer) {
        const options = await query(
          'SELECT id_opsi, label_opsi, teks_opsi FROM question_options WHERE id_soal = ?',
          [question.id_soal]
        );

        isCorrect = gradeAnswer(
          studentAnswer.jawaban,
          question.kunci_jawaban,
          question.jenis_soal,
          options || []
        );

        if (isCorrect) {
          poin = baseWeight;
          totalScore += poin;
        }

        await query(
          'UPDATE quiz_answers SET is_benar = ?, poin = ? WHERE id_jawaban = ?',
          [isCorrect, poin, studentAnswer.id_jawaban]
        );
      }
    }

    if (hasEssay) {
      // Hold score until teacher reviews essay answers
      await query(
        'UPDATE quiz_attempts SET skor = NULL, status = ? WHERE id_percobaan = ?',
        ['submitted', attemptId]
      );
      return;
    }

    const finalScore = totalWeight > 0 ? Math.round((totalScore / totalWeight) * 100) : 0;

    await query(
      'UPDATE quiz_attempts SET skor = ?, status = ? WHERE id_percobaan = ?',
      [finalScore, 'graded', attemptId]
    );
  } catch (error) {
    console.error('Grade quiz error:', error);
  }
}

// Grade individual answer
function gradeAnswer(studentAnswer, correctAnswer, questionType, options = []) {
  if (studentAnswer === undefined || studentAnswer === null || correctAnswer === undefined || correctAnswer === null) {
    return false;
  }

  const sAns = String(studentAnswer).trim();
  const cAns = String(correctAnswer).trim();
  const sAnsLower = sAns.toLowerCase();
  const cAnsLower = cAns.toLowerCase();

  // Try direct string match first
  if (sAnsLower === cAnsLower) return true;

  // Handle pilihan_ganda_multiple (JSON array format)
  if (questionType === 'pilihan_ganda_multiple') {
    try {
      const studentAnswers = Array.isArray(JSON.parse(sAns))
        ? JSON.parse(sAns).map(a => String(a).trim().toUpperCase())
        : [sAns.toUpperCase()];

      const correctAnswers = Array.isArray(JSON.parse(cAns))
        ? JSON.parse(cAns).map(a => String(a).trim().toUpperCase())
        : [cAns.toUpperCase()];

      // ALL student answers must be in correct answers (AND logic)
      return studentAnswers.every(ans => correctAnswers.includes(ans)) && studentAnswers.length > 0;
    } catch (e) {
      // If JSON parsing fails, treat as single answer
      return sAnsLower === cAnsLower;
    }
  }

  // Handle essai (keyword matching for auto-grading)
  if (questionType === 'essai') {
    // Extract keywords from correct answer
    const keywords = cAnsLower.split(',')
      .map(k => k.trim())
      .filter(k => k.length > 2);

    if (keywords.length === 0) return false;

    // Check if student answer contains any keyword
    const matchedKeywords = keywords.filter(keyword =>
      sAnsLower.includes(keyword)
    );

    // Need at least 50% of keywords to match for auto-pass
    return matchedKeywords.length >= (keywords.length / 2);
  }

  // Handle benar_salah - special case with auto-generated options
  if (questionType === 'benar_salah') {
    // If no options in DB, generate default options
    let benarSalahOptions = options;
    if (!options || options.length === 0) {
      benarSalahOptions = [
        { label_opsi: 'A', teks_opsi: 'Benar' },
        { label_opsi: 'B', teks_opsi: 'Salah' }
      ];
    }

    // Student answer could be: "A", "B", "Benar", or "Salah"
    // Correct answer is: "Benar" or "Salah"

    // Case 1: Student answered with label (A/B)
    const optByLabel = benarSalahOptions.find(o =>
      String(o.label_opsi).trim().toLowerCase() === sAnsLower
    );
    if (optByLabel && String(optByLabel.teks_opsi).trim().toLowerCase() === cAnsLower) {
      return true;
    }

    // Case 2: Student answered with text (Benar/Salah) - direct match
    if (sAnsLower === cAnsLower) {
      return true;
    }

    // Case 3: Correct answer is label (A/B), student answered text
    const optByCorrectLabel = benarSalahOptions.find(o =>
      String(o.label_opsi).trim().toLowerCase() === cAnsLower
    );
    if (optByCorrectLabel && String(optByCorrectLabel.teks_opsi).trim().toLowerCase() === sAnsLower) {
      return true;
    }

    return false;
  }

  // Handle pilihan_ganda with options
  if (options && options.length > 0 && questionType === 'pilihan_ganda') {
    // Student answered with label (A/B/C/D)
    const optByStudentLabel = options.find((o) => String(o.label_opsi).trim().toLowerCase() === sAnsLower);
    if (optByStudentLabel && String(optByStudentLabel.teks_opsi).trim().toLowerCase() === cAnsLower) return true;

    // Correct answer is label, student answered with text
    const optByCorrectLabel = options.find((o) => String(o.label_opsi).trim().toLowerCase() === cAnsLower);
    if (optByCorrectLabel && String(optByCorrectLabel.teks_opsi).trim().toLowerCase() === sAnsLower) return true;
  }

  // Handle isian_singkat
  if (questionType === 'isian_singkat') {
    return compareAnswers(studentAnswer, correctAnswer);
  }

  return false;
}

// Get quiz results helper
async function getQuizResult(attemptId) {
  const attempt = await queryOne(
    'SELECT id_percobaan, id_kuis, id_user, waktu_mulai, waktu_kirim, skor, status FROM quiz_attempts WHERE id_percobaan = ?',
    [attemptId]
  );

  if (!attempt) return null;

  // Get quiz info
  const quiz = await queryOne(
    'SELECT id_kuis, judul, durasi_menit, tampilkan_jawaban, tampilkan_pembahasan FROM quizzes WHERE id_kuis = ?',
    [attempt.id_kuis]
  );

  // Get all answers with questions
  const answers = await query(
    `SELECT qa.id_jawaban, qa.id_soal, qa.jawaban, qa.is_benar, qa.poin, q.pertanyaan, q.jenis_soal, q.kunci_jawaban, q.pembahasan
     FROM quiz_answers qa
     JOIN questions q ON qa.id_soal = q.id_soal
     WHERE qa.id_percobaan = ?`,
    [attemptId]
  );

  // Get options for multiple choice & true/false
  const answersWithOptions = await Promise.all(
    answers.map(async (a) => {
      if (
        a.jenis_soal === 'pilihan_ganda' ||
        a.jenis_soal === 'pilihan_ganda_multiple' ||
        a.jenis_soal === 'benar_salah'
      ) {
        let options = await query(
          'SELECT id_opsi, label_opsi, teks_opsi FROM question_options WHERE id_soal = ? ORDER BY urutan',
          [a.id_soal]
        );
        if ((!options || options.length === 0) && a.jenis_soal === 'benar_salah') {
          options = [
            { id_opsi: 1, label_opsi: 'A', teks_opsi: 'Benar', urutan: 1 },
            { id_opsi: 2, label_opsi: 'B', teks_opsi: 'Salah', urutan: 2 }
          ];
        }
        return { ...a, options };
      }
      return { ...a, options: [] };
    })
  );

  const awaitingGrading = attempt.status === 'submitted';

  // Hide correct answers/scores/explanations while waiting for teacher grading (or if disallowed)
  let answersForStudent = answersWithOptions.map((a) => {
    const copy = { ...a };
    if (awaitingGrading || !quiz.tampilkan_pembahasan) {
      delete copy.pembahasan;
    }
    if (awaitingGrading || !quiz.tampilkan_jawaban) {
      delete copy.kunci_jawaban;
    }
    if (awaitingGrading) {
      delete copy.is_benar;
      delete copy.poin;
    }
    return copy;
  });

  const totalCorrect = awaitingGrading ? null : answers.filter((a) => a.is_benar).length;

  return {
    id_percobaan: attempt.id_percobaan,
    id_kuis: attempt.id_kuis,
    judul_kuis: quiz.judul,
    status: attempt.status,
    awaiting_grading: awaitingGrading,
    waktu_mulai: attempt.waktu_mulai,
    waktu_kirim: attempt.waktu_kirim,
    skor: awaitingGrading ? null : attempt.skor,
    total_questions: answers.length,
    total_correct: totalCorrect,
    answers: answersForStudent
  };
}

// Get results
export async function getResults(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id_user;

    // Get attempt
    const attempt = await queryOne(
      'SELECT id_percobaan, status FROM quiz_attempts WHERE id_percobaan = ? AND id_user = ?',
      [id, userId]
    );

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: 'Hasil tidak ditemukan',
        data: null
      });
    }

    if (attempt.status !== 'graded' && attempt.status !== 'submitted') {
      return res.status(400).json({
        success: false,
        message: 'Kuis belum diselesaikan',
        data: null
      });
    }

    const result = await getQuizResult(id);

    res.json({
      success: true,
      message: 'Hasil kuis berhasil diambil',
      data: result
    });
  } catch (error) {
    console.error('Get results error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil hasil',
      data: null
    });
  }
}

// Get user's quiz attempts (for history)
export async function getUserAttempts(req, res) {
  try {
    const { quizId } = req.params;
    const userId = req.user.id_user;

    const attempts = await query(
      `SELECT id_percobaan, id_kuis, waktu_mulai, waktu_kirim, skor, status
       FROM quiz_attempts
       WHERE id_kuis = ? AND id_user = ?
       ORDER BY waktu_mulai DESC`,
      [quizId, userId]
    );

    res.json({
      success: true,
      message: 'Riwayat percobaan berhasil diambil',
      data: attempts
    });
  } catch (error) {
    console.error('Get user attempts error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil riwayat',
      data: null
    });
  }
}

// Record exit / tab-switch on an ongoing attempt and auto-fail (score 0) if limit exceeded
export async function recordQuizExit(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id_user;

    const attempt = await queryOne(
      'SELECT qa.id_percobaan, qa.id_kuis, qa.status, qa.jumlah_keluar, q.batas_keluar FROM quiz_attempts qa JOIN quizzes q ON qa.id_kuis = q.id_kuis WHERE qa.id_percobaan = ? AND qa.id_user = ?',
      [id, userId]
    );

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: 'Percobaan tidak ditemukan',
        data: null
      });
    }

    if (attempt.status !== 'ongoing') {
      return res.json({
        success: true,
        message: 'Percobaan sudah selesai',
        data: {
          exceeded: false,
          already_finished: true,
          jumlah_keluar: Number(attempt.jumlah_keluar || 0),
          batas_keluar:
            attempt.batas_keluar === null || attempt.batas_keluar === undefined
              ? null
              : Number(attempt.batas_keluar)
        }
      });
    }

    await query(
      'UPDATE quiz_attempts SET jumlah_keluar = COALESCE(jumlah_keluar, 0) + 1 WHERE id_percobaan = ?',
      [id]
    );

    const updated = await queryOne(
      'SELECT jumlah_keluar FROM quiz_attempts WHERE id_percobaan = ?',
      [id]
    );

    const newCount = Number(updated?.jumlah_keluar || 0);
    const batasKeluar =
      attempt.batas_keluar === null || attempt.batas_keluar === undefined
        ? null
        : Number(attempt.batas_keluar);

    const exceeded = batasKeluar !== null && newCount > batasKeluar;

    if (exceeded) {
      await query(
        'UPDATE quiz_attempts SET status = ?, waktu_kirim = NOW(), skor = 0, pelanggaran = true WHERE id_percobaan = ?',
        ['graded', id]
      );
      await query(
        'UPDATE quiz_answers SET is_benar = false, poin = 0 WHERE id_percobaan = ?',
        [id]
      );
      notifyQuizCompleted(id).catch(() => {});
    }

    res.json({
      success: true,
      message: exceeded
        ? 'Kesempatan keluar melebihi batas. Ujian otomatis diselesaikan dengan nilai 0.'
        : 'Keluar kuis tercatat',
      data: {
        exceeded,
        jumlah_keluar: newCount,
        batas_keluar: batasKeluar,
        ...(exceeded ? { skor: 0, status: 'graded' } : {})
      }
    });
  } catch (error) {
    console.error('Record quiz exit error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mencatat keluar kuis',
      data: null
    });
  }
}
