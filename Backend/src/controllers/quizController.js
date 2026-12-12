import { query, queryOne, transaction } from '../database/connection.js';
import { generateRandomCode } from '../utils/stringUtils.js';
import { notifyQuizPublished } from '../utils/notificationHelper.js';

// Create quiz (teacher only)
export async function createQuiz(req, res) {
  try {
    const teacherId = req.user.id_user;
    const {
      id_kelas,
      judul,
      deskripsi,
      durasi_menit,
      waktu_mulai,
      waktu_selesai,
      bisa_coba_ulang,
      tampilkan_jawaban,
      tampilkan_pembahasan,
      memerlukan_kode,
      kode_akses,
      acak_soal,
      acak_opsi,
      questions
    } = req.body;

    // Verify class ownership
    const classData = await queryOne(
      'SELECT id_pengajar FROM classes WHERE id_kelas = ?',
      [id_kelas]
    );

    if (!classData || classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kelas ini',
        data: null
      });
    }

    // Validate times
    const start = new Date(waktu_mulai);
    const end = new Date(waktu_selesai);

    if (start >= end) {
      return res.status(400).json({
        success: false,
        message: 'Waktu selesai harus lebih besar dari waktu mulai',
        data: null
      });
    }

    // Create quiz with questions using transaction
    const quizId = await transaction(async (connection) => {
      const [insertResult] = await connection.execute(
        `INSERT INTO quizzes 
         (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id_kelas,
          judul,
          deskripsi || null,
          durasi_menit,
          waktu_mulai,
          waktu_selesai,
          bisa_coba_ulang || false,
          tampilkan_jawaban || false,
          tampilkan_pembahasan || false
        ]
      );

      const newQuizId = insertResult.insertId;

      // Add questions to quiz
      if (questions && questions.length > 0) {
        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];
          await connection.execute(
            'INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES (?, ?, ?, ?)',
            [newQuizId, q.id_soal, q.bobot || 1.0, i + 1]
          );
        }
      }

      return newQuizId;
    });

    // Get created quiz
    const quiz = await getQuizWithQuestions(quizId);

    res.status(201).json({
      success: true,
      message: 'Kuis berhasil dibuat',
      data: quiz
    });
  } catch (error) {
    console.error('Create quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat membuat kuis',
      data: null
    });
  }
}

// Get quiz with questions helper
async function getQuizWithQuestions(quizId) {
  const quiz = await queryOne(
    `SELECT id_kuis, id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, 
            waktu_selesai, status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan, 
            created_at FROM quizzes WHERE id_kuis = ?`,
    [quizId]
  );

  if (!quiz) return null;

  const questions = await query(
    `SELECT qq.id_kuis_soal, qq.id_soal, qq.bobot, qq.urutan, q.pertanyaan, q.jenis_soal
     FROM quiz_questions qq
     JOIN questions q ON qq.id_soal = q.id_soal
     WHERE qq.id_kuis = ?
     ORDER BY qq.urutan`,
    [quizId]
  );

  // Load options for each question
  const questionsWithOptions = [];
  for (const q of (questions || [])) {
    if (q.jenis_soal === 'pilihan_ganda') {
      const options = await query(
        'SELECT id_opsi, label_opsi, teks_opsi, urutan FROM question_options WHERE id_soal = ? ORDER BY urutan',
        [q.id_soal]
      );
      questionsWithOptions.push({ ...q, options: options || [] });
    } else {
      questionsWithOptions.push({ ...q, options: [] });
    }
  }

  return {
    ...quiz,
    questions: questionsWithOptions
  };
}

// Get class quizzes
export async function getClassQuizzes(req, res) {
  try {
    const { classId } = req.params;
    const userId = req.user.id_user;
    const { page = 1, limit = 10, status } = req.query;

    // Verify access to class
    const classData = await queryOne(
      'SELECT id_pengajar FROM classes WHERE id_kelas = ?',
      [classId]
    );

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan',
        data: null
      });
    }

    // Teacher can see all quizzes in their class, student can see published only
    let whereConditions = ['q.id_kelas = ?'];
    let params = [classId];

    if (req.user.role === 'student') {
      // Verify student is member
      const isMember = await queryOne(
        'SELECT id_anggota FROM class_members WHERE id_kelas = ? AND id_user = ?',
        [classId, userId]
      );

      if (!isMember) {
        return res.status(403).json({
          success: false,
          message: 'Anda bukan anggota kelas ini',
          data: null
        });
      }

      whereConditions.push('q.status = ?');
      params.push('published');
    } else if (req.user.role === 'teacher') {
      if (classData.id_pengajar !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Anda tidak memiliki akses ke kelas ini',
          data: null
        });
      }
    }

    if (status) {
      whereConditions.push('q.status = ?');
      params.push(status);
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 10);
    const offset = (pageNum - 1) * limitNum;

    const whereClause = whereConditions.join(' AND ');

    // Get count
    const countResult = await queryOne(
      `SELECT COUNT(*) as total FROM quizzes q WHERE ${whereClause}`,
      params
    );

    // Get quizzes with question count
    const quizzes = await query(
      `SELECT q.id_kuis, q.judul, q.deskripsi, q.durasi_menit, q.waktu_mulai, q.waktu_selesai, 
              q.status, q.bisa_coba_ulang, q.created_at,
              COUNT(qq.id_soal) as total_soal
       FROM quizzes q 
       LEFT JOIN quiz_questions qq ON q.id_kuis = qq.id_kuis
       WHERE ${whereClause}
       GROUP BY q.id_kuis
       ORDER BY q.waktu_mulai DESC
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    res.json({
      success: true,
      message: 'Daftar kuis berhasil diambil',
      data: {
        quizzes,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total: countResult.total,
          total_pages: Math.ceil(countResult.total / limitNum)
        }
      }
    });
  } catch (error) {
    console.error('Get class quizzes error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil daftar kuis',
      data: null
    });
  }
}

// Get quiz detail
export async function getQuizDetail(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id_user;

    const quiz = await queryOne(
      `SELECT id_kuis, id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, status,
              bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan,
              memerlukan_kode, kode_akses, acak_soal, acak_opsi
       FROM quizzes WHERE id_kuis = ?`,
      [id]
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null
      });
    }

    // Get class
    const classData = await queryOne(
      'SELECT id_pengajar FROM classes WHERE id_kelas = ?',
      [quiz.id_kelas]
    );

    // Check access
    if (req.user.role === 'teacher') {
      if (classData.id_pengajar !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Anda tidak memiliki akses ke kuis ini',
          data: null
        });
      }
    } else if (req.user.role === 'student') {
      if (quiz.status !== 'published') {
        return res.status(403).json({
          success: false,
          message: 'Kuis belum dipublikasikan',
          data: null
        });
      }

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
    }

    // Get questions (don't include answers for students)
    let questionQuery = `
      SELECT qq.id_kuis_soal, qq.id_soal, qq.bobot, qq.urutan, q.pertanyaan, q.jenis_soal`;

    if (req.user.role === 'teacher') {
      questionQuery += ', q.kunci_jawaban, q.pembahasan';
    }

    questionQuery += `
      FROM quiz_questions qq
      JOIN questions q ON qq.id_soal = q.id_soal
      WHERE qq.id_kuis = ?
      ORDER BY qq.urutan`;

    const questions = await query(questionQuery, [id]);

    // Get options for multiple choice
    let questionsWithOptions = questions;
    if (req.user.role === 'teacher' || quiz.status === 'published') {
      questionsWithOptions = [];
      for (const q of questions) {
        if (q.jenis_soal === 'pilihan_ganda') {
          const options = await query(
            'SELECT id_opsi, label_opsi, teks_opsi FROM question_options WHERE id_soal = ? ORDER BY urutan',
            [q.id_soal]
          );
          questionsWithOptions.push({ ...q, options: options || [] });
        } else {
          questionsWithOptions.push(q);
        }
      }
    }

    if (req.user.role === 'student') {
      delete quiz.kode_akses;
    }

    res.json({
      success: true,
      message: 'Detail kuis berhasil diambil',
      data: {
        ...quiz,
        questions: questionsWithOptions
      }
    });
  } catch (error) {
    console.error('Get quiz detail error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil detail kuis',
      data: null
    });
  }
}

// Update quiz (teacher only)
export async function updateQuiz(req, res) {
  try {
    const { id } = req.params;
    const teacherId = req.user.id_user;
    const { judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan, memerlukan_kode, kode_akses, acak_soal, acak_opsi, questions } = req.body;

    console.log('Update Quiz Request:', { id, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan });

    // Check ownership
    const quiz = await queryOne(
      'SELECT id_kelas FROM quizzes WHERE id_kuis = ?',
      [id]
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null
      });
    }

    const classData = await queryOne(
      'SELECT id_pengajar FROM classes WHERE id_kelas = ?',
      [quiz.id_kelas]
    );

    if (classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk mengubah kuis ini',
        data: null
      });
    }

    // Update quiz using transaction
    const formatMySQLDateTime = (val) => {
      if (!val) return null;
      const s = String(val);
      return s.includes('T') ? s.slice(0, 19).replace('T', ' ') : s;
    };

    await transaction(async (connection) => {
      const updates = [];
      const values = [];

      if (judul !== undefined && judul) {
        updates.push('judul = ?');
        values.push(judul);
      }
      if (deskripsi !== undefined) {
        updates.push('deskripsi = ?');
        values.push(deskripsi || null);
      }
      if (durasi_menit !== undefined && durasi_menit) {
        updates.push('durasi_menit = ?');
        values.push(durasi_menit);
      }
      if (waktu_mulai !== undefined && waktu_mulai) {
        updates.push('waktu_mulai = ?');
        values.push(formatMySQLDateTime(waktu_mulai));
      }
      if (waktu_selesai !== undefined && waktu_selesai) {
        updates.push('waktu_selesai = ?');
        values.push(formatMySQLDateTime(waktu_selesai));
      }
      // Always update boolean fields even if false
      if (bisa_coba_ulang !== undefined) {
        updates.push('bisa_coba_ulang = ?');
        values.push(bisa_coba_ulang ? 1 : 0);
      }
      if (tampilkan_jawaban !== undefined) {
        updates.push('tampilkan_jawaban = ?');
        values.push(tampilkan_jawaban ? 1 : 0);
      }
      if (tampilkan_pembahasan !== undefined) {
        updates.push('tampilkan_pembahasan = ?');
        values.push(tampilkan_pembahasan ? 1 : 0);
      }
      if (memerlukan_kode !== undefined) {
        updates.push('memerlukan_kode = ?');
        values.push(memerlukan_kode ? 1 : 0);
      }
      if (kode_akses !== undefined) {
        updates.push('kode_akses = ?');
        values.push(kode_akses || null);
      }
      if (acak_soal !== undefined) {
        updates.push('acak_soal = ?');
        values.push(acak_soal ? 1 : 0);
      }
      if (acak_opsi !== undefined) {
        updates.push('acak_opsi = ?');
        values.push(acak_opsi ? 1 : 0);
      }

      console.log('Updates array:', updates);
      console.log('Values array:', values);

      if (updates.length > 0) {
        values.push(id);
        await connection.execute(
          `UPDATE quizzes SET ${updates.join(', ')} WHERE id_kuis = ?`,
          values
        );
        console.log('Quiz updated successfully');
      } else {
        console.log('No fields to update (all values unchanged)');
      }

      // Update questions if provided
      if (questions && Array.isArray(questions) && questions.length > 0) {
        await connection.execute('DELETE FROM quiz_questions WHERE id_kuis = ?', [id]);

        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];
          let questionId = q.id_soal;

          if (q.pertanyaan) {
            let jenisSoal = q.jenis_soal || 'pilihan_ganda';
            if (jenisSoal === 'esai') jenisSoal = 'isian_singkat';
            const kunciJawaban = (q.kunci_jawaban !== undefined && q.kunci_jawaban !== null && String(q.kunci_jawaban).trim() !== '')
              ? String(q.kunci_jawaban).trim()
              : '-';

            if (questionId) {
              await connection.execute(
                `UPDATE questions SET pertanyaan = ?, jenis_soal = ?, kunci_jawaban = ?, pembahasan = ? WHERE id_soal = ?`,
                [q.pertanyaan, jenisSoal, kunciJawaban, q.pembahasan || null, questionId]
              );
              await connection.execute('DELETE FROM question_options WHERE id_soal = ?', [questionId]);
            } else {
              const [qRes] = await connection.execute(
                `INSERT INTO questions (id_pengajar, pertanyaan, jenis_soal, kunci_jawaban, pembahasan) VALUES (?, ?, ?, ?, ?)`,
                [teacherId, q.pertanyaan, jenisSoal, kunciJawaban, q.pembahasan || null]
              );
              questionId = qRes.insertId;
            }

            if (jenisSoal === 'pilihan_ganda' && Array.isArray(q.options)) {
              for (let j = 0; j < q.options.length; j++) {
                const opt = q.options[j];
                const label = opt.label || opt.label_opsi || String.fromCharCode(65 + j);
                const teks = opt.teks ?? opt.teks_opsi ?? String(opt);
                await connection.execute(
                  'INSERT INTO question_options (id_soal, label_opsi, teks_opsi, urutan) VALUES (?, ?, ?, ?)',
                  [questionId, label, teks, j + 1]
                );
              }
            }
          }

          if (questionId) {
            await connection.execute(
              'INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES (?, ?, ?, ?)',
              [id, questionId, q.bobot || 1.0, i + 1]
            );
          }
        }
      }
    });

    const updatedQuiz = await getQuizWithQuestions(id);

    res.json({
      success: true,
      message: 'Kuis berhasil diupdate',
      data: updatedQuiz
    });
  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengupdate kuis',
      data: null
    });
  }
}

// Delete quiz (teacher only)
export async function deleteQuiz(req, res) {
  try {
    const { id } = req.params;
    const teacherId = req.user.id_user;

    // Check ownership
    const quiz = await queryOne(
      'SELECT id_kelas FROM quizzes WHERE id_kuis = ?',
      [id]
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null
      });
    }

    const classData = await queryOne(
      'SELECT id_pengajar FROM classes WHERE id_kelas = ?',
      [quiz.id_kelas]
    );

    if (classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk menghapus kuis ini',
        data: null
      });
    }

    // Delete quiz (cascade will delete quiz_questions, quiz_attempts, quiz_answers)
    await query('DELETE FROM quizzes WHERE id_kuis = ?', [id]);

    res.json({
      success: true,
      message: 'Kuis berhasil dihapus',
      data: null
    });
  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menghapus kuis',
      data: null
    });
  }
}

// Publish quiz (teacher only)
export async function publishQuiz(req, res) {
  try {
    const { id } = req.params;
    const teacherId = req.user.id_user;

    // Check ownership
    const quiz = await queryOne(
      'SELECT id_kelas, status FROM quizzes WHERE id_kuis = ?',
      [id]
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null
      });
    }

    const classData = await queryOne(
      'SELECT id_pengajar FROM classes WHERE id_kelas = ?',
      [quiz.id_kelas]
    );

    if (classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kuis ini',
        data: null
      });
    }

    if (quiz.status === 'published') {
      return res.status(400).json({
        success: false,
        message: 'Kuis sudah dipublikasikan',
        data: null
      });
    }

    // Update status
    await query('UPDATE quizzes SET status = ? WHERE id_kuis = ?', ['published', id]);

    // Send notifications to all students in the class
    await notifyQuizPublished(id);

    res.json({
      success: true,
      message: 'Kuis berhasil dipublikasikan',
      data: null
    });
  } catch (error) {
    console.error('Publish quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mempublikasikan kuis',
      data: null
    });
  }
}

// Close quiz (teacher only)
export async function closeQuiz(req, res) {
  try {
    const { id } = req.params;
    const teacherId = req.user.id_user;

    // Check ownership
    const quiz = await queryOne(
      'SELECT id_kelas, status FROM quizzes WHERE id_kuis = ?',
      [id]
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null
      });
    }

    const classData = await queryOne(
      'SELECT id_pengajar FROM classes WHERE id_kelas = ?',
      [quiz.id_kelas]
    );

    if (classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kuis ini',
        data: null
      });
    }

    // Update status
    await query('UPDATE quizzes SET status = ? WHERE id_kuis = ?', ['closed', id]);

    res.json({
      success: true,
      message: 'Kuis berhasil ditutup',
      data: null
    });
  } catch (error) {
    console.error('Close quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menutup kuis',
      data: null
    });
  }
}


// Get open quizzes (published and not closed, before end time)
export async function getOpenQuizzes(req, res) {
  try {
    const userId = req.user.id_user;
    const { page = 1, limit = 10, search } = req.query;

    // Get all classes user is member of
    const userClasses = await query(
      'SELECT id_kelas FROM class_members WHERE id_user = ?',
      [userId]
    );

    if (!userClasses || userClasses.length === 0) {
      return res.json({
        success: true,
        message: 'Tidak ada kuis yang tersedia',
        data: {
          quizzes: [],
          pagination: {
            current_page: 1,
            per_page: parseInt(limit) || 10,
            total: 0,
            total_pages: 0
          }
        }
      });
    }

    const classIds = userClasses.map(c => c.id_kelas);
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 10);
    const offset = (pageNum - 1) * limitNum;

    // Build where clause
    const placeholders = classIds.map(() => '?').join(',');
    let whereClause = `q.id_kelas IN (${placeholders}) AND q.status = 'published' AND q.waktu_selesai > NOW()`;
    let params = [...classIds];

    if (search) {
      whereClause += ' AND (q.judul LIKE ? OR q.deskripsi LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    // Get count
    const countResult = await queryOne(
      `SELECT COUNT(*) as total FROM quizzes q WHERE ${whereClause}`,
      params
    );

    // Get quizzes basic info
    const quizzes = await query(
      `SELECT 
        q.id_kuis, q.judul, q.deskripsi, q.durasi_menit, q.waktu_mulai, 
        q.waktu_selesai, q.bisa_coba_ulang, q.tampilkan_jawaban, 
        q.tampilkan_pembahasan, q.created_at,
        c.nama_kelas,
        TIMESTAMPDIFF(MINUTE, NOW(), q.waktu_selesai) as sisa_waktu
       FROM quizzes q
       JOIN classes c ON q.id_kelas = c.id_kelas
       WHERE ${whereClause}
       ORDER BY q.waktu_selesai ASC
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    // Get attempt data for each quiz separately
    const formattedQuizzes = [];
    for (const quiz of quizzes) {
      let sudahDikerjakan = 0;
      let skorTerakhir = null;
      let totalSoal = 0;

      try {
        const attemptData = await queryOne(
          'SELECT COUNT(*) as count FROM quiz_attempts WHERE id_kuis = ? AND id_user = ?',
          [quiz.id_kuis, userId]
        );
        sudahDikerjakan = attemptData?.count || 0;

        const scoreData = await queryOne(
          'SELECT skor FROM quiz_attempts WHERE id_kuis = ? AND id_user = ? ORDER BY created_at DESC LIMIT 1',
          [quiz.id_kuis, userId]
        );
        skorTerakhir = scoreData?.skor || null;

        const soalData = await queryOne(
          'SELECT COUNT(*) as count FROM quiz_questions WHERE id_kuis = ?',
          [quiz.id_kuis]
        );
        totalSoal = soalData?.count || 0;
      } catch (err) {
        console.error('Error getting quiz details:', err);
      }

      formattedQuizzes.push({
        ...quiz,
        sudah_dikerjakan: sudahDikerjakan,
        skor_terakhir: skorTerakhir,
        total_soal: totalSoal,
        status_kuis: quiz.sisa_waktu > 0 ? 'terbuka' : 'ditutup',
        bisa_dikerjakan: quiz.sisa_waktu > 0 && (!quiz.bisa_coba_ulang ? sudahDikerjakan === 0 : true)
      });
    }

    res.json({
      success: true,
      message: 'Daftar kuis terbuka berhasil diambil',
      data: {
        quizzes: formattedQuizzes,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total: countResult.total || 0,
          total_pages: Math.ceil((countResult.total || 0) / limitNum)
        }
      }
    });
  } catch (error) {
    console.error('Get open quizzes error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil daftar kuis terbuka',
      data: null,
      error: error.message
    });
  }
}

// Get quiz questions (for quiz attempt)
export async function getQuizQuestions(req, res) {
  try {
    const { id } = req.params;
    const userId = req.user.id_user;

    // Get quiz with questions
    const quiz = await getQuizWithQuestions(id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz tidak ditemukan'
      });
    }

    // Check if user has access
    const accessCheck = await queryOne(
      `SELECT 1 FROM class_members 
       WHERE id_kelas = ? AND id_user = ?`,
      [quiz.id_kelas, userId]
    );

    if (!accessCheck) {
      // Check if teacher
      const isTeacher = await queryOne(
        `SELECT 1 FROM classes 
         WHERE id_kelas = ? AND id_pengajar = ?`,
        [quiz.id_kelas, userId]
      );
      
      if (!isTeacher) {
        return res.status(403).json({
          success: false,
          message: 'Anda tidak memiliki akses ke quiz ini'
        });
      }
    }

    // Return questions without correct answers
    const questions = quiz.questions.map(q => {
      const questionObj = {
        id_soal: q.id_soal,
        pertanyaan: q.pertanyaan,
        jenis_soal: q.jenis_soal,
        bobot: q.bobot,
        urutan: q.urutan
      };

      if (q.options && q.options.length > 0) {
        questionObj.options = q.options.map(opt => ({
          id_opsi: opt.id_opsi,
          label_opsi: opt.label_opsi,
          teks_opsi: opt.teks_opsi,
          urutan: opt.urutan
        }));
      }

      return questionObj;
    });

    res.json({
      success: true,
      data: questions
    });
  } catch (error) {
    console.error('Error in getQuizQuestions:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
}
