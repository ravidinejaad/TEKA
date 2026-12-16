import { col, getNextSequence } from '../database/connection.js';
import { compareAnswers } from '../utils/stringUtils.js';
import { notifyQuizCompleted } from '../utils/notificationHelper.js';

// Deterministic PRNG shuffle (seeded by attempt/question ID) so order stays consistent on resume/refresh
function seededShuffle(array, seed) {
  if (!Array.isArray(array) || array.length <= 1) return [...(array || [])];
  const result = [...array];
  let s = (Number(seed) || 1) >>> 0;
  for (let i = result.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  // Guarantee at least one position changed when length > 1
  const unchanged = result.every((item, idx) => item === array[idx]);
  if (unchanged) {
    return [...result.slice(1), result[0]];
  }
  return result;
}

// Shared helper to load quiz questions with options and optional student answers
async function loadAttemptQuestions(quizId, attemptId = null, options = {}) {
  const { acak_soal = false, acak_opsi = false, loadSavedAnswers = Boolean(attemptId) } = options;
  const qzid = Number(quizId);
  let qqList = await col('quiz_questions')
    .find({ id_kuis: qzid })
    .sort({ urutan: 1 })
    .toArray();

  if (qqList.length === 0) return [];

  if (acak_soal && qqList.length > 1) {
    qqList = seededShuffle(qqList, (attemptId || qzid) * 7919 + qzid);
  }

  const questionIds = qqList.map((qq) => qq.id_soal);

  const [questionDocs, optionDocs, savedAnswers] = await Promise.all([
    col('questions').find({ id_soal: { $in: questionIds } }).toArray(),
    col('question_options')
      .find(
        { id_soal: { $in: questionIds } },
        { projection: { _id: 0, id_soal: 1, id_opsi: 1, label_opsi: 1, teks_opsi: 1, urutan: 1 } }
      )
      .sort({ urutan: 1 })
      .toArray(),
    loadSavedAnswers && attemptId
      ? col('quiz_answers').find({ id_percobaan: Number(attemptId) }).toArray()
      : Promise.resolve([]),
  ]);

  const qMap = new Map(questionDocs.map((q) => [q.id_soal, q]));
  const optMap = new Map();
  for (const opt of optionDocs) {
    if (!optMap.has(opt.id_soal)) optMap.set(opt.id_soal, []);
    optMap.get(opt.id_soal).push({
      id_opsi: opt.id_opsi,
      label_opsi: opt.label_opsi,
      teks_opsi: opt.teks_opsi,
    });
  }

  const answersMap = new Map(savedAnswers.map((a) => [a.id_soal, a.jawaban]));

  return qqList
    .map((qq) => {
      const q = qMap.get(qq.id_soal);
      if (!q) return null;

      let qOptions = [];
      if (
        q.jenis_soal === 'pilihan_ganda' ||
        q.jenis_soal === 'pilihan_ganda_multiple' ||
        q.jenis_soal === 'benar_salah'
      ) {
        qOptions = optMap.get(q.id_soal) || [];
        if (qOptions.length === 0 && q.jenis_soal === 'benar_salah') {
          qOptions = [
            { id_opsi: 1, label_opsi: 'A', teks_opsi: 'Benar', urutan: 1 },
            { id_opsi: 2, label_opsi: 'B', teks_opsi: 'Salah', urutan: 2 },
          ];
        }
        if (
          acak_opsi &&
          qOptions.length > 1 &&
          (q.jenis_soal === 'pilihan_ganda' || q.jenis_soal === 'pilihan_ganda_multiple')
        ) {
          qOptions = seededShuffle(qOptions, (attemptId || qzid) * 100003 + q.id_soal * 31);
        }
      }

      return {
        id_kuis_soal: qq.id_kuis_soal,
        id_soal: qq.id_soal,
        bobot: qq.bobot,
        urutan: qq.urutan,
        pertanyaan: q.pertanyaan,
        jenis_soal: q.jenis_soal,
        options: qOptions,
        ...(loadSavedAnswers && attemptId
          ? { student_answer: answersMap.has(qq.id_soal) ? answersMap.get(qq.id_soal) : null }
          : {}),
      };
    })
    .filter(Boolean);
}

// Start quiz attempt
export async function startQuizAttempt(req, res) {
  try {
    const userId = Number(req.user.id_user);
    const quizId = Number(req.body.id_kuis);
    const { kode_akses } = req.body;

    const quiz = await col('quizzes').findOne({ id_kuis: quizId });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null,
      });
    }

    if (quiz.status !== 'published') {
      return res.status(400).json({
        success: false,
        message: 'Kuis belum dipublikasikan atau sudah ditutup',
        data: null,
      });
    }

    const isMember = await col('class_members').findOne(
      { id_kelas: quiz.id_kelas, id_user: userId },
      { projection: { id_anggota: 1 } }
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'Anda bukan anggota kelas ini',
        data: null,
      });
    }

    const now = new Date();
    const startTime = quiz.waktu_mulai ? new Date(quiz.waktu_mulai) : null;
    const endTime = quiz.waktu_selesai ? new Date(quiz.waktu_selesai) : null;

    if (startTime && now < startTime) {
      return res.status(400).json({
        success: false,
        message: 'Kuis belum dimulai',
        data: null,
      });
    }

    if (endTime && now > endTime) {
      return res.status(400).json({
        success: false,
        message: 'Kuis sudah berakhir',
        data: null,
      });
    }

    const existingAttempt = await col('quiz_attempts').findOne(
      { id_kuis: quizId, id_user: userId, status: 'ongoing' },
      { sort: { waktu_mulai: -1 } }
    );

    const normalizedBatasKeluar =
      quiz.batas_keluar === null || quiz.batas_keluar === undefined
        ? null
        : Number(quiz.batas_keluar);

    if (existingAttempt) {
      const deadline = new Date(existingAttempt.waktu_batas);
      if (now >= deadline) {
        await col('quiz_attempts').updateOne(
          { id_percobaan: existingAttempt.id_percobaan },
          { $set: { status: 'submitted', waktu_kirim: deadline, updated_at: now } }
        );
        await gradeQuiz(existingAttempt.id_percobaan);
        notifyQuizCompleted(existingAttempt.id_percobaan).catch(() => {});

        if (!quiz.bisa_coba_ulang) {
          return res.status(400).json({
            success: false,
            message: 'Waktu pengerjaan Anda sebelumnya telah habis dan jawaban sudah dikirim otomatis.',
            data: { expired_attempt_id: existingAttempt.id_percobaan },
          });
        }
      } else {
        const questionsWithOptions = await loadAttemptQuestions(quizId, existingAttempt.id_percobaan, {
          acak_soal: Boolean(quiz.acak_soal),
          acak_opsi: Boolean(quiz.acak_opsi),
          loadSavedAnswers: true,
        });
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
            acak_soal: Boolean(quiz.acak_soal),
            acak_opsi: Boolean(quiz.acak_opsi),
            server_shuffled: true,
            batas_keluar: normalizedBatasKeluar,
            jumlah_keluar: Number(existingAttempt.jumlah_keluar || 0),
            resumed: true,
            questions: questionsWithOptions,
          },
        });
      }
    }

    if (quiz.memerlukan_kode) {
      if (!kode_akses) {
        return res.status(400).json({
          success: false,
          message: 'Kode akses diperlukan untuk memulai kuis ini',
          data: null,
        });
      }

      if (kode_akses.toUpperCase() !== String(quiz.kode_akses || '').toUpperCase()) {
        return res.status(403).json({
          success: false,
          message: 'Kode akses salah. Silakan coba lagi.',
          data: null,
        });
      }
    }

    if (!quiz.bisa_coba_ulang) {
      const completedAttempt = await col('quiz_attempts').findOne(
        { id_kuis: quizId, id_user: userId, status: { $in: ['submitted', 'graded'] } },
        { projection: { id_percobaan: 1 } }
      );

      if (completedAttempt) {
        return res.status(400).json({
          success: false,
          message: 'Anda sudah menyelesaikan kuis ini dan tidak bisa mengulang',
          data: null,
        });
      }
    }

    const waktuBatas = new Date(now.getTime() + quiz.durasi_menit * 60000);
    const attemptId = await getNextSequence('quiz_attempts');

    await col('quiz_attempts').insertOne({
      id_percobaan: attemptId,
      id_kuis: quizId,
      id_user: userId,
      waktu_mulai: now,
      waktu_batas: waktuBatas,
      waktu_kirim: null,
      skor: null,
      status: 'ongoing',
      pelanggaran: false,
      jumlah_keluar: 0,
      created_at: now,
      updated_at: now,
    });

    const questionsWithOptions = await loadAttemptQuestions(quizId, attemptId, {
      acak_soal: Boolean(quiz.acak_soal),
      acak_opsi: Boolean(quiz.acak_opsi),
      loadSavedAnswers: false,
    });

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
        acak_soal: Boolean(quiz.acak_soal),
        acak_opsi: Boolean(quiz.acak_opsi),
        server_shuffled: true,
        batas_keluar: normalizedBatasKeluar,
        jumlah_keluar: 0,
        resumed: false,
        questions: questionsWithOptions,
      },
    });
  } catch (error) {
    console.error('Start quiz attempt error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat memulai kuis',
      data: null,
    });
  }
}

// Get current attempt
export async function getCurrentAttempt(req, res) {
  try {
    const attemptId = Number(req.params.id);
    const userId = Number(req.user.id_user);

    const attempt = await col('quiz_attempts').findOne({
      id_percobaan: attemptId,
      id_user: userId,
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: 'Percobaan tidak ditemukan',
        data: null,
      });
    }

    if (attempt.status === 'submitted' || attempt.status === 'graded') {
      return res.status(400).json({
        success: false,
        message: 'Percobaan sudah selesai',
        data: null,
      });
    }

    const now = new Date();
    const deadline = new Date(attempt.waktu_batas);
    if (now >= deadline) {
      await col('quiz_attempts').updateOne(
        { id_percobaan: attemptId },
        { $set: { status: 'submitted', waktu_kirim: deadline, updated_at: now } }
      );
      await gradeQuiz(attemptId);
      notifyQuizCompleted(attemptId).catch(() => {});
      return res.status(400).json({
        success: false,
        message: 'Waktu pengerjaan telah habis dan kuis otomatis dikirim',
        data: { expired: true, id_percobaan: attempt.id_percobaan },
      });
    }

    const quiz = await col('quizzes').findOne({ id_kuis: attempt.id_kuis });
    const questionsWithData = await loadAttemptQuestions(attempt.id_kuis, attemptId, {
      acak_soal: Boolean(quiz?.acak_soal),
      acak_opsi: Boolean(quiz?.acak_opsi),
      loadSavedAnswers: true,
    });
    const remainingSeconds = Math.max(0, Math.floor((deadline.getTime() - now.getTime()) / 1000));

    const normalizedBatasKeluar =
      quiz?.batas_keluar === null || quiz?.batas_keluar === undefined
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
        durasi_menit: quiz?.durasi_menit,
        acak_soal: Boolean(quiz?.acak_soal),
        acak_opsi: Boolean(quiz?.acak_opsi),
        server_shuffled: true,
        batas_keluar: normalizedBatasKeluar,
        jumlah_keluar: Number(attempt.jumlah_keluar || 0),
        status: attempt.status,
        questions: questionsWithData,
      },
    });
  } catch (error) {
    console.error('Get current attempt error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil data percobaan',
      data: null,
    });
  }
}

// Auto-save answer
export async function saveAnswer(req, res) {
  try {
    const attemptId = Number(req.params.id);
    const userId = Number(req.user.id_user);
    const questionId = Number(req.body.id_soal);
    const { jawaban } = req.body;

    const attempt = await col('quiz_attempts').findOne(
      { id_percobaan: attemptId, id_user: userId },
      { projection: { id_percobaan: 1, status: 1 } }
    );

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: 'Percobaan tidak ditemukan',
        data: null,
      });
    }

    if (attempt.status !== 'ongoing') {
      return res.status(400).json({
        success: false,
        message: 'Percobaan sudah selesai',
        data: null,
      });
    }

    const existingAnswer = await col('quiz_answers').findOne(
      { id_percobaan: attemptId, id_soal: questionId },
      { projection: { id_jawaban: 1 } }
    );

    const now = new Date();
    const answerStr = jawaban === null || jawaban === undefined ? '' : String(jawaban);

    if (existingAnswer) {
      await col('quiz_answers').updateOne(
        { id_percobaan: attemptId, id_soal: questionId },
        { $set: { jawaban: answerStr, updated_at: now } }
      );
    } else {
      const id_jawaban = await getNextSequence('quiz_answers');
      await col('quiz_answers').insertOne({
        id_jawaban,
        id_percobaan: attemptId,
        id_soal: questionId,
        jawaban: answerStr,
        is_benar: null,
        poin: null,
        created_at: now,
        updated_at: now,
      });
    }

    res.json({
      success: true,
      message: 'Jawaban berhasil disimpan',
      data: null,
    });
  } catch (error) {
    console.error('Save answer error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menyimpan jawaban',
      data: null,
    });
  }
}

// Submit quiz
export async function submitQuiz(req, res) {
  try {
    const attemptId = Number(req.params.id);
    const userId = Number(req.user.id_user);
    const { pelanggaran } = req.body;

    const attempt = await col('quiz_attempts').findOne({
      id_percobaan: attemptId,
      id_user: userId,
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: 'Percobaan tidak ditemukan',
        data: null,
      });
    }

    if (attempt.status !== 'ongoing') {
      return res.status(400).json({
        success: false,
        message: 'Percobaan sudah selesai',
        data: null,
      });
    }

    const now = new Date();
    const hasViolation = Boolean(pelanggaran);

    await col('quiz_attempts').updateOne(
      { id_percobaan: attemptId },
      {
        $set: {
          status: 'submitted',
          waktu_kirim: now,
          pelanggaran: hasViolation,
          updated_at: now,
        },
      }
    );

    if (hasViolation) {
      await col('quiz_attempts').updateOne(
        { id_percobaan: attemptId },
        { $set: { skor: 0, status: 'graded', updated_at: new Date() } }
      );
      await col('quiz_answers').updateMany(
        { id_percobaan: attemptId },
        { $set: { is_benar: false, poin: 0, updated_at: new Date() } }
      );
    } else {
      await gradeQuiz(attemptId);
    }

    notifyQuizCompleted(attemptId).catch(() => {});

    const result = await getQuizResult(attemptId);

    res.json({
      success: true,
      message: hasViolation ? 'Kuis disubmit dengan pelanggaran' : 'Kuis berhasil disubmit',
      data: result,
    });
  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengirim kuis',
      data: null,
    });
  }
}

// Grade quiz helper (defers final score & grading status if quiz has essay questions)
async function gradeQuiz(attemptId) {
  try {
    const aid = Number(attemptId);
    const attempt = await col('quiz_attempts').findOne(
      { id_percobaan: aid },
      { projection: { id_kuis: 1 } }
    );
    if (!attempt) return;

    const qqList = await col('quiz_questions').find({ id_kuis: attempt.id_kuis }).toArray();
    const questionIds = qqList.map((qq) => qq.id_soal);

    const [questionDocs, optionDocs, answerDocs] = await Promise.all([
      questionIds.length ? col('questions').find({ id_soal: { $in: questionIds } }).toArray() : [],
      questionIds.length ? col('question_options').find({ id_soal: { $in: questionIds } }).toArray() : [],
      col('quiz_answers').find({ id_percobaan: aid }).toArray(),
    ]);

    const qMap = new Map(questionDocs.map((q) => [q.id_soal, q]));
    const optMap = new Map();
    for (const opt of optionDocs) {
      if (!optMap.has(opt.id_soal)) optMap.set(opt.id_soal, []);
      optMap.get(opt.id_soal).push(opt);
    }
    const ansMap = new Map(answerDocs.map((a) => [a.id_soal, a]));

    const questions = qqList
      .map((qq) => {
        const q = qMap.get(qq.id_soal);
        if (!q) return null;
        return {
          id_soal: qq.id_soal,
          bobot: qq.bobot,
          jenis_soal: q.jenis_soal,
          kunci_jawaban: q.kunci_jawaban,
        };
      })
      .filter(Boolean);

    const hasEssay = questions.some(
      (q) => q.jenis_soal === 'essai' || q.jenis_soal === 'isian_singkat'
    );

    let totalScore = 0;
    let totalWeight = 0;
    const now = new Date();

    for (const question of questions) {
      const baseWeight = parseFloat(question.bobot) || 1;
      totalWeight += baseWeight;

      const studentAnswer = ansMap.get(question.id_soal);
      const isEssayQuestion =
        question.jenis_soal === 'essai' || question.jenis_soal === 'isian_singkat';

      if (isEssayQuestion) {
        if (studentAnswer) {
          await col('quiz_answers').updateOne(
            { id_jawaban: studentAnswer.id_jawaban },
            { $set: { is_benar: null, poin: 0, updated_at: now } }
          );
        }
        continue;
      }

      if (studentAnswer) {
        const options = optMap.get(question.id_soal) || [];
        const isCorrect = gradeAnswer(
          studentAnswer.jawaban,
          question.kunci_jawaban,
          question.jenis_soal,
          options
        );
        const poin = isCorrect ? baseWeight : 0;
        if (isCorrect) totalScore += poin;

        await col('quiz_answers').updateOne(
          { id_jawaban: studentAnswer.id_jawaban },
          { $set: { is_benar: isCorrect, poin, updated_at: now } }
        );
      }
    }

    if (hasEssay) {
      await col('quiz_attempts').updateOne(
        { id_percobaan: aid },
        { $set: { skor: null, status: 'submitted', updated_at: now } }
      );
      return;
    }

    const finalScore = totalWeight > 0 ? Math.round((totalScore / totalWeight) * 100) : 0;

    await col('quiz_attempts').updateOne(
      { id_percobaan: aid },
      { $set: { skor: finalScore, status: 'graded', updated_at: now } }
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

  if (sAnsLower === cAnsLower) return true;

  if (questionType === 'pilihan_ganda_multiple') {
    try {
      const studentAnswers = Array.isArray(JSON.parse(sAns))
        ? JSON.parse(sAns).map((a) => String(a).trim().toUpperCase())
        : [sAns.toUpperCase()];

      const correctAnswers = Array.isArray(JSON.parse(cAns))
        ? JSON.parse(cAns).map((a) => String(a).trim().toUpperCase())
        : [cAns.toUpperCase()];

      return studentAnswers.every((ans) => correctAnswers.includes(ans)) && studentAnswers.length > 0;
    } catch {
      return sAnsLower === cAnsLower;
    }
  }

  if (questionType === 'essai') {
    const keywords = cAnsLower
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length > 2);

    if (keywords.length === 0) return false;

    const matchedKeywords = keywords.filter((keyword) => sAnsLower.includes(keyword));
    return matchedKeywords.length >= keywords.length / 2;
  }

  if (questionType === 'benar_salah') {
    let benarSalahOptions = options;
    if (!options || options.length === 0) {
      benarSalahOptions = [
        { label_opsi: 'A', teks_opsi: 'Benar' },
        { label_opsi: 'B', teks_opsi: 'Salah' },
      ];
    }

    const optByLabel = benarSalahOptions.find(
      (o) => String(o.label_opsi).trim().toLowerCase() === sAnsLower
    );
    if (optByLabel && String(optByLabel.teks_opsi).trim().toLowerCase() === cAnsLower) {
      return true;
    }

    if (sAnsLower === cAnsLower) return true;

    const optByCorrectLabel = benarSalahOptions.find(
      (o) => String(o.label_opsi).trim().toLowerCase() === cAnsLower
    );
    if (optByCorrectLabel && String(optByCorrectLabel.teks_opsi).trim().toLowerCase() === sAnsLower) {
      return true;
    }

    return false;
  }

  if (options && options.length > 0 && questionType === 'pilihan_ganda') {
    const optByStudentLabel = options.find((o) => String(o.label_opsi).trim().toLowerCase() === sAnsLower);
    if (optByStudentLabel && String(optByStudentLabel.teks_opsi).trim().toLowerCase() === cAnsLower) return true;

    const optByCorrectLabel = options.find((o) => String(o.label_opsi).trim().toLowerCase() === cAnsLower);
    if (optByCorrectLabel && String(optByCorrectLabel.teks_opsi).trim().toLowerCase() === sAnsLower) return true;
  }

  if (questionType === 'isian_singkat') {
    return compareAnswers(studentAnswer, correctAnswer);
  }

  return false;
}

// Get quiz results helper
async function getQuizResult(attemptId) {
  const aid = Number(attemptId);
  const attempt = await col('quiz_attempts').findOne({ id_percobaan: aid });
  if (!attempt) return null;

  const [quiz, answerDocs] = await Promise.all([
    col('quizzes').findOne({ id_kuis: attempt.id_kuis }),
    col('quiz_answers').find({ id_percobaan: aid }).toArray(),
  ]);

  const questionIds = answerDocs.map((a) => a.id_soal);
  const [questionDocs, optionDocs] =
    questionIds.length === 0
      ? [[], []]
      : await Promise.all([
          col('questions').find({ id_soal: { $in: questionIds } }).toArray(),
          col('question_options')
            .find(
              { id_soal: { $in: questionIds } },
              { projection: { _id: 0, id_soal: 1, id_opsi: 1, label_opsi: 1, teks_opsi: 1, urutan: 1 } }
            )
            .sort({ urutan: 1 })
            .toArray(),
        ]);

  const qMap = new Map(questionDocs.map((q) => [q.id_soal, q]));
  const optMap = new Map();
  for (const opt of optionDocs) {
    if (!optMap.has(opt.id_soal)) optMap.set(opt.id_soal, []);
    optMap.get(opt.id_soal).push({
      id_opsi: opt.id_opsi,
      label_opsi: opt.label_opsi,
      teks_opsi: opt.teks_opsi,
    });
  }

  const awaitingGrading = attempt.status === 'submitted';

  const answersWithOptions = answerDocs
    .map((a) => {
      const q = qMap.get(a.id_soal);
      if (!q) return null;

      let options = [];
      if (
        q.jenis_soal === 'pilihan_ganda' ||
        q.jenis_soal === 'pilihan_ganda_multiple' ||
        q.jenis_soal === 'benar_salah'
      ) {
        options = optMap.get(a.id_soal) || [];
        if (options.length === 0 && q.jenis_soal === 'benar_salah') {
          options = [
            { id_opsi: 1, label_opsi: 'A', teks_opsi: 'Benar', urutan: 1 },
            { id_opsi: 2, label_opsi: 'B', teks_opsi: 'Salah', urutan: 2 },
          ];
        }
      }

      const item = {
        id_jawaban: a.id_jawaban,
        id_soal: a.id_soal,
        jawaban: a.jawaban,
        is_benar: a.is_benar,
        poin: a.poin,
        pertanyaan: q.pertanyaan,
        jenis_soal: q.jenis_soal,
        kunci_jawaban: q.kunci_jawaban,
        pembahasan: q.pembahasan,
        options,
      };

      if (awaitingGrading || !quiz?.tampilkan_pembahasan) delete item.pembahasan;
      if (awaitingGrading || !quiz?.tampilkan_jawaban) delete item.kunci_jawaban;
      if (awaitingGrading) {
        delete item.is_benar;
        delete item.poin;
      }

      return item;
    })
    .filter(Boolean);

  const totalCorrect = awaitingGrading ? null : answerDocs.filter((a) => a.is_benar).length;

  return {
    id_percobaan: attempt.id_percobaan,
    id_kuis: attempt.id_kuis,
    judul_kuis: quiz?.judul,
    status: attempt.status,
    awaiting_grading: awaitingGrading,
    waktu_mulai: attempt.waktu_mulai,
    waktu_kirim: attempt.waktu_kirim,
    skor: awaitingGrading ? null : attempt.skor,
    total_questions: answersWithOptions.length,
    total_correct: totalCorrect,
    answers: answersWithOptions,
  };
}

// Get results
export async function getResults(req, res) {
  try {
    const attemptId = Number(req.params.id);
    const userId = Number(req.user.id_user);

    const attempt = await col('quiz_attempts').findOne(
      { id_percobaan: attemptId, id_user: userId },
      { projection: { id_percobaan: 1, status: 1 } }
    );

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: 'Hasil tidak ditemukan',
        data: null,
      });
    }

    if (attempt.status !== 'graded' && attempt.status !== 'submitted') {
      return res.status(400).json({
        success: false,
        message: 'Kuis belum diselesaikan',
        data: null,
      });
    }

    const result = await getQuizResult(attemptId);

    res.json({
      success: true,
      message: 'Hasil kuis berhasil diambil',
      data: result,
    });
  } catch (error) {
    console.error('Get results error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil hasil',
      data: null,
    });
  }
}

// Get user's quiz attempts (for history)
export async function getUserAttempts(req, res) {
  try {
    const quizId = Number(req.params.quizId);
    const userId = Number(req.user.id_user);

    const attempts = await col('quiz_attempts')
      .find(
        { id_kuis: quizId, id_user: userId },
        {
          projection: {
            _id: 0,
            id_percobaan: 1,
            id_kuis: 1,
            waktu_mulai: 1,
            waktu_kirim: 1,
            skor: 1,
            status: 1,
          },
        }
      )
      .sort({ waktu_mulai: -1 })
      .toArray();

    res.json({
      success: true,
      message: 'Riwayat percobaan berhasil diambil',
      data: attempts,
    });
  } catch (error) {
    console.error('Get user attempts error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil riwayat',
      data: null,
    });
  }
}

// Record exit / tab-switch on an ongoing attempt and auto-fail (score 0) if limit exceeded
export async function recordQuizExit(req, res) {
  try {
    const attemptId = Number(req.params.id);
    const userId = Number(req.user.id_user);

    const attempt = await col('quiz_attempts').findOne({
      id_percobaan: attemptId,
      id_user: userId,
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: 'Percobaan tidak ditemukan',
        data: null,
      });
    }

    const quiz = await col('quizzes').findOne(
      { id_kuis: attempt.id_kuis },
      { projection: { batas_keluar: 1 } }
    );

    const batasKeluar =
      quiz?.batas_keluar === null || quiz?.batas_keluar === undefined
        ? null
        : Number(quiz.batas_keluar);

    if (attempt.status !== 'ongoing') {
      return res.json({
        success: true,
        message: 'Percobaan sudah selesai',
        data: {
          exceeded: false,
          already_finished: true,
          jumlah_keluar: Number(attempt.jumlah_keluar || 0),
          batas_keluar: batasKeluar,
        },
      });
    }

    const updated = await col('quiz_attempts').findOneAndUpdate(
      { id_percobaan: attemptId },
      { $inc: { jumlah_keluar: 1 }, $set: { updated_at: new Date() } },
      { returnDocument: 'after' }
    );

    const newCount = Number(updated?.jumlah_keluar || 0);
    const exceeded = batasKeluar !== null && newCount > batasKeluar;

    if (exceeded) {
      const now = new Date();
      await col('quiz_attempts').updateOne(
        { id_percobaan: attemptId },
        {
          $set: {
            status: 'graded',
            waktu_kirim: now,
            skor: 0,
            pelanggaran: true,
            updated_at: now,
          },
        }
      );
      await col('quiz_answers').updateMany(
        { id_percobaan: attemptId },
        { $set: { is_benar: false, poin: 0, updated_at: now } }
      );
      notifyQuizCompleted(attemptId).catch(() => {});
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
        ...(exceeded ? { skor: 0, status: 'graded' } : {}),
      },
    });
  } catch (error) {
    console.error('Record quiz exit error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mencatat keluar kuis',
      data: null,
    });
  }
}
