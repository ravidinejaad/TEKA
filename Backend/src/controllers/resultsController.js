import { col, getNextSequence } from '../database/connection.js';
import { exportQuizResultsToExcel, exportLeaderboardToExcel } from '../utils/exportExcel.js';
import { exportQuizResultsToPDF, exportLeaderboardToPDF } from '../utils/exportPDF.js';
import { notifyQuizGraded } from '../utils/notificationHelper.js';

async function verifyTeacherQuizOwnership(quizId, teacherId) {
  const quiz = await col('quizzes').findOne({ id_kuis: Number(quizId) });
  if (!quiz) return null;
  const cls = await col('classes').findOne(
    { id_kelas: quiz.id_kelas },
    { projection: { id_pengajar: 1 } }
  );
  if (!cls || cls.id_pengajar !== Number(teacherId)) return null;
  return { ...quiz, id_pengajar: cls.id_pengajar };
}

async function computeClassLeaderboard(classId, limitNum = null) {
  const cid = Number(classId);
  const [members, classQuizzes] = await Promise.all([
    col('class_members').find({ id_kelas: cid }).toArray(),
    col('quizzes').find({ id_kelas: cid }, { projection: { id_kuis: 1 } }).toArray(),
  ]);

  if (members.length === 0) return [];

  const userIds = members.map((m) => m.id_user);
  const quizIds = classQuizzes.map((q) => q.id_kuis);

  const [users, gradedAttempts] = await Promise.all([
    col('users').find({ id_user: { $in: userIds } }, { projection: { id_user: 1, nama: 1 } }).toArray(),
    quizIds.length > 0
      ? col('quiz_attempts')
          .find({
            id_user: { $in: userIds },
            id_kuis: { $in: quizIds },
            status: 'graded',
          })
          .toArray()
      : Promise.resolve([]),
  ]);

  const attemptsByUser = new Map();
  for (const att of gradedAttempts) {
    if (!attemptsByUser.has(att.id_user)) attemptsByUser.set(att.id_user, []);
    attemptsByUser.get(att.id_user).push(att);
  }

  const rows = users.map((u) => {
    const atts = attemptsByUser.get(u.id_user) || [];
    const scores = atts.map((a) => a.skor).filter((s) => s !== null && s !== undefined).map(Number);
    const totalQuizzes = atts.length;
    const avgScore =
      scores.length > 0
        ? Number((scores.reduce((acc, s) => acc + s, 0) / scores.length).toFixed(2))
        : null;
    const highestScore = scores.length > 0 ? Math.max(...scores) : null;
    const excellentCount = scores.filter((s) => s >= 80).length;

    return {
      id_user: u.id_user,
      nama: u.nama,
      total_quizzes: totalQuizzes,
      average_score: avgScore,
      highest_score: highestScore,
      excellent_count: excellentCount,
    };
  });

  rows.sort((a, b) => {
    const avgA = a.average_score ?? -1;
    const avgB = b.average_score ?? -1;
    if (avgB !== avgA) return avgB - avgA;
    return b.total_quizzes - a.total_quizzes;
  });

  const sliced = limitNum ? rows.slice(0, limitNum) : rows;
  return sliced.map((r, idx) => ({
    ranking: idx + 1,
    ...r,
  }));
}

// Get quiz results for teacher (all students)
export async function getQuizResults(req, res) {
  try {
    const quizId = Number(req.params.quizId);
    const teacherId = Number(req.user.id_user);
    const { page = 1, limit = 10 } = req.query;

    const quiz = await verifyTeacherQuizOwnership(quizId, teacherId);
    if (!quiz) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke hasil kuis ini',
        data: null,
      });
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 10);
    const offset = (pageNum - 1) * limitNum;

    const allAttempts = await col('quiz_attempts')
      .find({ id_kuis: quizId, status: { $in: ['submitted', 'graded'] } })
      .toArray();

    allAttempts.sort((a, b) => {
      const aSub = a.status === 'submitted' ? 1 : 0;
      const bSub = b.status === 'submitted' ? 1 : 0;
      if (aSub !== bSub) return bSub - aSub;
      const sA = a.skor ?? -1;
      const sB = b.skor ?? -1;
      if (sB !== sA) return sB - sA;
      const tA = a.waktu_kirim ? new Date(a.waktu_kirim).getTime() : 0;
      const tB = b.waktu_kirim ? new Date(b.waktu_kirim).getTime() : 0;
      return tA - tB;
    });

    const total = allAttempts.length;
    const pagedAttempts = allAttempts.slice(offset, offset + limitNum);

    const userIds = [...new Set(pagedAttempts.map((a) => a.id_user))];
    const attemptIds = pagedAttempts.map((a) => a.id_percobaan);

    const [users, answers] = await Promise.all([
      userIds.length
        ? col('users').find({ id_user: { $in: userIds } }, { projection: { id_user: 1, nama: 1, email: 1 } }).toArray()
        : [],
      attemptIds.length
        ? col('quiz_answers').find({ id_percobaan: { $in: attemptIds } }).toArray()
        : [],
    ]);

    const userMap = new Map(users.map((u) => [u.id_user, u]));
    const ansStats = new Map();
    for (const ans of answers) {
      if (!ansStats.has(ans.id_percobaan)) ansStats.set(ans.id_percobaan, { total: 0, correct: 0 });
      const st = ansStats.get(ans.id_percobaan);
      st.total++;
      if (ans.is_benar === true) st.correct++;
    }

    const results = pagedAttempts.map((att) => {
      const u = userMap.get(att.id_user) || {};
      const st = ansStats.get(att.id_percobaan) || { total: 0, correct: 0 };
      return {
        id_percobaan: att.id_percobaan,
        status: att.status,
        id_user: att.id_user,
        nama: u.nama || null,
        email: u.email || null,
        waktu_mulai: att.waktu_mulai,
        waktu_kirim: att.waktu_kirim,
        skor: att.skor,
        total_questions: st.total,
        correct_answers: st.correct,
      };
    });

    res.json({
      success: true,
      message: 'Hasil kuis berhasil diambil',
      data: {
        results,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total,
          total_pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Get quiz results error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil hasil kuis',
      data: null,
    });
  }
}

// Get quiz analytics
export async function getQuizAnalytics(req, res) {
  try {
    const quizId = Number(req.params.quizId);
    const teacherId = Number(req.user.id_user);

    const quiz = await verifyTeacherQuizOwnership(quizId, teacherId);
    if (!quiz) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke analytics kuis ini',
        data: null,
      });
    }

    const [gradedAttempts, qqList] = await Promise.all([
      col('quiz_attempts').find({ id_kuis: quizId, status: 'graded' }).toArray(),
      col('quiz_questions').find({ id_kuis: quizId }).toArray(),
    ]);

    const scores = gradedAttempts
      .map((a) => a.skor)
      .filter((s) => s !== null && s !== undefined)
      .map(Number);

    const uniqueStudents = new Set(gradedAttempts.map((a) => a.id_user)).size;
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

    const attemptIds = gradedAttempts.map((a) => a.id_percobaan);
    const questionIds = qqList.map((qq) => qq.id_soal);

    const [questionDocs, answers] = await Promise.all([
      questionIds.length
        ? col('questions').find({ id_soal: { $in: questionIds } }).sort({ id_soal: 1 }).toArray()
        : [],
      attemptIds.length
        ? col('quiz_answers').find({ id_percobaan: { $in: attemptIds } }).toArray()
        : [],
    ]);

    const answersByQ = new Map();
    for (const ans of answers) {
      if (!answersByQ.has(ans.id_soal)) answersByQ.set(ans.id_soal, { total: 0, correct: 0 });
      const st = answersByQ.get(ans.id_soal);
      st.total++;
      if (ans.is_benar === true) st.correct++;
    }

    const questionStats = questionDocs.map((q) => {
      const st = answersByQ.get(q.id_soal) || { total: 0, correct: 0 };
      return {
        id_soal: q.id_soal,
        pertanyaan: q.pertanyaan,
        jenis_soal: q.jenis_soal,
        total_answered: st.total,
        correct_count: st.correct,
        correct_percentage: st.total > 0 ? Number(((st.correct / st.total) * 100).toFixed(2)) : null,
      };
    });

    res.json({
      success: true,
      message: 'Analytics kuis berhasil diambil',
      data: {
        overall: {
          total_attempts: gradedAttempts.length,
          unique_students: uniqueStudents,
          average_score: Math.round(avgScore),
          highest_score: scores.length > 0 ? Math.max(...scores) : 0,
          lowest_score: scores.length > 0 ? Math.min(...scores) : 0,
          score_distribution: {
            excellent: scores.filter((s) => s >= 80).length,
            good: scores.filter((s) => s >= 60 && s < 80).length,
            average: scores.filter((s) => s >= 40 && s < 60).length,
            poor: scores.filter((s) => s < 40).length,
          },
        },
        question_stats: questionStats,
      },
    });
  } catch (error) {
    console.error('Get quiz analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil analytics kuis',
      data: null,
    });
  }
}

// Get class leaderboard
export async function getClassLeaderboard(req, res) {
  try {
    const classId = Number(req.params.classId);
    const userId = Number(req.user.id_user);
    const { limit = 10 } = req.query;

    const classData = await col('classes').findOne(
      { id_kelas: classId },
      { projection: { id_pengajar: 1 } }
    );

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan',
        data: null,
      });
    }

    if (req.user.role === 'student') {
      const isMember = await col('class_members').findOne(
        { id_kelas: classId, id_user: userId },
        { projection: { id_anggota: 1 } }
      );
      if (!isMember) {
        return res.status(403).json({
          success: false,
          message: 'Anda bukan anggota kelas ini',
          data: null,
        });
      }
    } else if (req.user.role === 'teacher' && classData.id_pengajar !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kelas ini',
        data: null,
      });
    }

    const limitNum = Math.min(100, parseInt(limit) || 10);
    const leaderboard = await computeClassLeaderboard(classId, limitNum);

    res.json({
      success: true,
      message: 'Leaderboard kelas berhasil diambil',
      data: {
        leaderboard,
        total_members: leaderboard.length,
      },
    });
  } catch (error) {
    console.error('Get class leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil leaderboard',
      data: null,
    });
  }
}

// Get user's quiz history
export async function getUserQuizHistory(req, res) {
  try {
    const userId = Number(req.user.id_user);
    const { page = 1, limit = 10 } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 10);
    const offset = (pageNum - 1) * limitNum;

    const allAttempts = await col('quiz_attempts')
      .find({ id_user: userId, status: { $in: ['submitted', 'graded'] } })
      .toArray();

    allAttempts.sort((a, b) => {
      const tA = new Date(a.waktu_kirim || a.waktu_mulai).getTime();
      const tB = new Date(b.waktu_kirim || b.waktu_mulai).getTime();
      return tB - tA;
    });

    const total = allAttempts.length;
    const paged = allAttempts.slice(offset, offset + limitNum);

    const quizIds = [...new Set(paged.map((a) => a.id_kuis))];
    const attemptIds = paged.map((a) => a.id_percobaan);

    const [quizzes, qqDocs, correctAnswers] = await Promise.all([
      quizIds.length ? col('quizzes').find({ id_kuis: { $in: quizIds } }).toArray() : [],
      quizIds.length ? col('quiz_questions').find({ id_kuis: { $in: quizIds } }).toArray() : [],
      attemptIds.length
        ? col('quiz_answers').find({ id_percobaan: { $in: attemptIds }, is_benar: true }).toArray()
        : [],
    ]);

    const classIds = [...new Set(quizzes.map((q) => q.id_kelas))];
    const classes =
      classIds.length > 0 ? await col('classes').find({ id_kelas: { $in: classIds } }).toArray() : [];

    const quizMap = new Map(quizzes.map((q) => [q.id_kuis, q]));
    const classMap = new Map(classes.map((c) => [c.id_kelas, c]));

    const soalCountMap = new Map();
    for (const qq of qqDocs) {
      if (!soalCountMap.has(qq.id_kuis)) soalCountMap.set(qq.id_kuis, new Set());
      soalCountMap.get(qq.id_kuis).add(qq.id_soal);
    }

    const correctCountMap = new Map();
    for (const ans of correctAnswers) {
      correctCountMap.set(ans.id_percobaan, (correctCountMap.get(ans.id_percobaan) || 0) + 1);
    }

    const history = paged
      .map((qa) => {
        const q = quizMap.get(qa.id_kuis);
        if (!q) return null;
        const c = classMap.get(q.id_kelas);
        return {
          id_percobaan: qa.id_percobaan,
          id_kuis: qa.id_kuis,
          status: qa.status,
          quiz_title: q.judul,
          nama_kelas: c?.nama_kelas ?? null,
          waktu_mulai: qa.waktu_mulai,
          waktu_kirim: qa.waktu_kirim,
          skor: qa.skor,
          pelanggaran: qa.pelanggaran,
          total_questions: soalCountMap.get(qa.id_kuis)?.size || 0,
          correct_answers: correctCountMap.get(qa.id_percobaan) || 0,
        };
      })
      .filter(Boolean);

    res.json({
      success: true,
      message: 'Riwayat kuis berhasil diambil',
      data: {
        history,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total,
          total_pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Get user quiz history error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil riwayat kuis',
      data: null,
    });
  }
}

// Get user statistics
export async function getUserStatistics(req, res) {
  try {
    const userId = Number(req.user.id_user);

    const gradedAttempts = await col('quiz_attempts')
      .find({ id_user: userId, status: 'graded' })
      .toArray();

    const scores = gradedAttempts
      .map((a) => a.skor)
      .filter((s) => s !== null && s !== undefined)
      .map(Number);

    const avgScore =
      scores.length > 0
        ? Number((scores.reduce((acc, s) => acc + s, 0) / scores.length).toFixed(2))
        : 0;

    res.json({
      success: true,
      message: 'Statistik user berhasil diambil',
      data: {
        total_quizzes: gradedAttempts.length,
        average_score: avgScore,
        highest_score: scores.length > 0 ? Math.max(...scores) : 0,
        lowest_score: scores.length > 0 ? Math.min(...scores) : 0,
        score_distribution: {
          excellent: scores.filter((s) => s >= 80).length,
          good: scores.filter((s) => s >= 60 && s < 80).length,
          average: scores.filter((s) => s >= 40 && s < 60).length,
          poor: scores.filter((s) => s < 40).length,
        },
      },
    });
  } catch (error) {
    console.error('Get user statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil statistik user',
      data: null,
    });
  }
}

// Export quiz results to Excel/PDF
export async function exportQuizResults(req, res) {
  try {
    const quizId = Number(req.params.quizId);
    const { format = 'xlsx' } = req.query;
    const teacherId = Number(req.user.id_user);

    const quiz = await verifyTeacherQuizOwnership(quizId, teacherId);
    if (!quiz) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke hasil kuis ini',
        data: null,
      });
    }

    const attempts = await col('quiz_attempts')
      .find({ id_kuis: quizId, status: 'graded' })
      .sort({ skor: -1, waktu_kirim: 1 })
      .toArray();

    if (attempts.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Belum ada hasil kuis yang dapat diexport',
        data: null,
      });
    }

    const userIds = [...new Set(attempts.map((a) => a.id_user))];
    const attemptIds = attempts.map((a) => a.id_percobaan);

    const [users, answers] = await Promise.all([
      col('users').find({ id_user: { $in: userIds } }, { projection: { id_user: 1, nama: 1, email: 1 } }).toArray(),
      col('quiz_answers').find({ id_percobaan: { $in: attemptIds } }).toArray(),
    ]);

    const userMap = new Map(users.map((u) => [u.id_user, u]));
    const ansStats = new Map();
    for (const ans of answers) {
      if (!ansStats.has(ans.id_percobaan)) ansStats.set(ans.id_percobaan, { total: 0, correct: 0 });
      const st = ansStats.get(ans.id_percobaan);
      st.total++;
      if (ans.is_benar === true) st.correct++;
    }

    const results = attempts.map((att) => {
      const u = userMap.get(att.id_user) || {};
      const st = ansStats.get(att.id_percobaan) || { total: 0, correct: 0 };
      return {
        id_percobaan: att.id_percobaan,
        id_user: att.id_user,
        nama: u.nama || '',
        email: u.email || '',
        waktu_mulai: att.waktu_mulai,
        waktu_kirim: att.waktu_kirim,
        skor: att.skor,
        total_questions: st.total,
        correct_answers: st.correct,
      };
    });

    let fileBuffer;
    let filename;
    let contentType;

    if (format === 'pdf') {
      fileBuffer = await exportQuizResultsToPDF(quiz, results);
      filename = `Rekap_${quiz.judul.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.pdf`;
      contentType = 'application/pdf';
    } else {
      fileBuffer = exportQuizResultsToExcel(quiz, results);
      filename = `Rekap_${quiz.judul.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.xlsx`;
      contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(fileBuffer);
  } catch (error) {
    console.error('Export quiz results error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat export hasil kuis',
      data: null,
    });
  }
}

// Export class leaderboard
export async function exportClassLeaderboard(req, res) {
  try {
    const classId = Number(req.params.classId);
    const { format = 'xlsx' } = req.query;
    const teacherId = Number(req.user.id_user);

    const classData = await col('classes').findOne(
      { id_kelas: classId },
      { projection: { _id: 0, id_kelas: 1, nama_kelas: 1, id_pengajar: 1 } }
    );

    if (!classData || classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kelas ini',
        data: null,
      });
    }

    const leaderboard = await computeClassLeaderboard(classId);

    if (leaderboard.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Belum ada data leaderboard yang dapat diexport',
        data: null,
      });
    }

    let fileBuffer;
    let filename;
    let contentType;

    if (format === 'pdf') {
      fileBuffer = await exportLeaderboardToPDF(classData, leaderboard);
      filename = `Leaderboard_${classData.nama_kelas.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.pdf`;
      contentType = 'application/pdf';
    } else {
      fileBuffer = exportLeaderboardToExcel(classData, leaderboard);
      filename = `Leaderboard_${classData.nama_kelas.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.xlsx`;
      contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(fileBuffer);
  } catch (error) {
    console.error('Export leaderboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat export leaderboard',
      data: null,
    });
  }
}

// Get user progress over time (for chart)
export async function getUserProgress(req, res) {
  try {
    const userId = Number(req.user.id_user);
    const { period = '30d' } = req.query;

    let daysAgo;
    switch (period) {
      case '7d':
        daysAgo = 7;
        break;
      case '30d':
        daysAgo = 30;
        break;
      case '90d':
        daysAgo = 90;
        break;
      case 'all':
        daysAgo = 36500;
        break;
      default:
        daysAgo = 30;
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);
    startDate.setHours(0, 0, 0, 0);

    const attempts = await col('quiz_attempts')
      .find({
        id_user: userId,
        status: 'graded',
        waktu_kirim: { $gte: startDate },
      })
      .sort({ waktu_kirim: 1 })
      .toArray();

    const byDate = new Map();
    for (const att of attempts) {
      if (!att.waktu_kirim) continue;
      const dateStr = new Date(att.waktu_kirim).toISOString().split('T')[0];
      if (!byDate.has(dateStr)) byDate.set(dateStr, []);
      byDate.get(dateStr).push(att);
    }

    const sortedDates = [...byDate.keys()].sort();
    const progress = [];
    const cumulative = [];
    let cumCount = 0;
    let cumScoreSum = 0;
    let cumScoreCount = 0;

    for (const date of sortedDates) {
      const list = byDate.get(date);
      const scores = list.map((a) => a.skor).filter((s) => s !== null && s !== undefined).map(Number);

      progress.push({
        date,
        quiz_count: list.length,
        avg_score:
          scores.length > 0
            ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2))
            : null,
        highest_score: scores.length > 0 ? Math.max(...scores) : null,
        lowest_score: scores.length > 0 ? Math.min(...scores) : null,
      });

      cumCount += list.length;
      for (const s of scores) {
        cumScoreSum += s;
        cumScoreCount++;
      }

      cumulative.push({
        date,
        cumulative_quizzes: cumCount,
        cumulative_avg: cumScoreCount > 0 ? Number((cumScoreSum / cumScoreCount).toFixed(4)) : null,
      });
    }

    res.json({
      success: true,
      message: 'Progress user berhasil diambil',
      data: {
        period,
        progress_by_date: progress,
        cumulative_stats: cumulative,
      },
    });
  } catch (error) {
    console.error('Get user progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil progress user',
      data: null,
    });
  }
}

// Get student attempt details for teacher review & essay grading
export async function getAttemptForGrading(req, res) {
  try {
    const attemptId = Number(req.params.attemptId);
    const teacherId = Number(req.user.id_user);

    const attemptDoc = await col('quiz_attempts').findOne({ id_percobaan: attemptId });
    if (!attemptDoc) {
      return res.status(404).json({
        success: false,
        message: 'Data pengerjaan tidak ditemukan',
        data: null,
      });
    }

    const [quiz, student] = await Promise.all([
      col('quizzes').findOne({ id_kuis: attemptDoc.id_kuis }),
      col('users').findOne({ id_user: attemptDoc.id_user }, { projection: { nama: 1, email: 1 } }),
    ]);

    const cls = quiz
      ? await col('classes').findOne({ id_kelas: quiz.id_kelas }, { projection: { id_pengajar: 1 } })
      : null;

    if (!cls || (cls.id_pengajar !== teacherId && req.user.role !== 'admin')) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke penilaian ini',
        data: null,
      });
    }

    const attempt = {
      id_percobaan: attemptDoc.id_percobaan,
      id_kuis: attemptDoc.id_kuis,
      id_user: attemptDoc.id_user,
      status: attemptDoc.status,
      skor: attemptDoc.skor,
      waktu_mulai: attemptDoc.waktu_mulai,
      waktu_kirim: attemptDoc.waktu_kirim,
      judul_kuis: quiz?.judul || null,
      id_pengajar: cls.id_pengajar,
      nama_siswa: student?.nama || null,
      email_siswa: student?.email || null,
    };

    const [qqList, answerDocs] = await Promise.all([
      col('quiz_questions').find({ id_kuis: attemptDoc.id_kuis }).sort({ urutan: 1 }).toArray(),
      col('quiz_answers').find({ id_percobaan: attemptId }).toArray(),
    ]);

    const questionIds = qqList.map((qq) => qq.id_soal);
    const questionDocs = questionIds.length
      ? await col('questions').find({ id_soal: { $in: questionIds } }).toArray()
      : [];

    const qMap = new Map(questionDocs.map((q) => [q.id_soal, q]));
    const ansMap = new Map(answerDocs.map((a) => [a.id_soal, a]));

    const questions = qqList
      .map((qq) => {
        const q = qMap.get(qq.id_soal);
        if (!q) return null;
        const ans = ansMap.get(qq.id_soal);
        return {
          id_soal: qq.id_soal,
          bobot: qq.bobot,
          urutan: qq.urutan,
          pertanyaan: q.pertanyaan,
          jenis_soal: q.jenis_soal,
          kunci_jawaban: q.kunci_jawaban,
          id_jawaban: ans?.id_jawaban ?? null,
          jawaban: ans?.jawaban ?? null,
          is_benar: ans?.is_benar ?? null,
          poin: ans?.poin ?? null,
        };
      })
      .filter(Boolean);

    res.json({
      success: true,
      message: 'Detail jawaban siswa berhasil diambil',
      data: {
        attempt,
        questions,
      },
    });
  } catch (error) {
    console.error('Get attempt for grading error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil detail jawaban siswa',
      data: null,
    });
  }
}

// Submit teacher's manual grades (e.g. for essay questions) and finalize attempt score
export async function gradeAttempt(req, res) {
  try {
    const attemptId = Number(req.params.attemptId);
    const teacherId = Number(req.user.id_user);
    const { grades } = req.body;

    const attemptDoc = await col('quiz_attempts').findOne({ id_percobaan: attemptId });
    if (!attemptDoc) {
      return res.status(404).json({
        success: false,
        message: 'Data pengerjaan tidak ditemukan',
        data: null,
      });
    }

    const quiz = await col('quizzes').findOne({ id_kuis: attemptDoc.id_kuis });
    const cls = quiz
      ? await col('classes').findOne({ id_kelas: quiz.id_kelas }, { projection: { id_pengajar: 1 } })
      : null;

    if (!cls || (cls.id_pengajar !== teacherId && req.user.role !== 'admin')) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk menilai percobaan ini',
        data: null,
      });
    }

    const qqList = await col('quiz_questions').find({ id_kuis: attemptDoc.id_kuis }).toArray();
    const questionIds = qqList.map((qq) => qq.id_soal);
    const questionDocs = questionIds.length
      ? await col('questions').find({ id_soal: { $in: questionIds } }).toArray()
      : [];
    const qTypeMap = new Map(questionDocs.map((q) => [q.id_soal, q.jenis_soal]));

    const questionMetaMap = new Map(
      qqList.map((qq) => {
        const jenis = qTypeMap.get(qq.id_soal);
        return [
          Number(qq.id_soal),
          {
            bobot: parseFloat(qq.bobot) || 1,
            isEssay: jenis === 'essai' || jenis === 'isian_singkat',
          },
        ];
      })
    );

    const now = new Date();
    if (Array.isArray(grades)) {
      for (const item of grades) {
        const qId = Number(item.id_soal);
        const meta = questionMetaMap.get(qId);
        if (!meta || !meta.isEssay) continue;

        const maxWeight = meta.bobot;
        const rawPoin = parseFloat(item.poin);
        const clampedPoin = Number.isNaN(rawPoin) ? 0 : Math.max(0, Math.min(maxWeight, rawPoin));
        const isCorrect = clampedPoin >= maxWeight * 0.5;

        const existingAnswer = await col('quiz_answers').findOne(
          { id_percobaan: attemptId, id_soal: qId },
          { projection: { id_jawaban: 1 } }
        );

        if (existingAnswer) {
          await col('quiz_answers').updateOne(
            { id_jawaban: existingAnswer.id_jawaban },
            { $set: { poin: clampedPoin, is_benar: isCorrect, updated_at: now } }
          );
        } else {
          const id_jawaban = await getNextSequence('quiz_answers');
          await col('quiz_answers').insertOne({
            id_jawaban,
            id_percobaan: attemptId,
            id_soal: qId,
            jawaban: '',
            is_benar: isCorrect,
            poin: clampedPoin,
            created_at: now,
            updated_at: now,
          });
        }
      }
    }

    const allAnswers = await col('quiz_answers').find({ id_percobaan: attemptId }).toArray();
    const pointsMap = new Map(allAnswers.map((a) => [Number(a.id_soal), parseFloat(a.poin) || 0]));

    let totalScore = 0;
    let totalWeight = 0;
    for (const [qId, meta] of questionMetaMap.entries()) {
      totalWeight += meta.bobot;
      totalScore += pointsMap.get(qId) || 0;
    }

    const finalScore = totalWeight > 0 ? Math.round((totalScore / totalWeight) * 100) : 0;

    await col('quiz_attempts').updateOne(
      { id_percobaan: attemptId },
      { $set: { skor: finalScore, status: 'graded', updated_at: now } }
    );

    notifyQuizGraded(attemptId).catch(() => {});

    res.json({
      success: true,
      message: 'Nilai siswa berhasil disimpan',
      data: {
        id_percobaan: attemptId,
        skor: finalScore,
        status: 'graded',
      },
    });
  } catch (error) {
    console.error('Grade attempt error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menyimpan nilai siswa',
      data: null,
    });
  }
}
