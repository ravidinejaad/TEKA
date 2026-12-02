import { query, queryOne } from '../database/connection.js';

// Get teacher statistics
export async function getTeacherStats(req, res) {
  try {
    const teacherId = req.user.id_user;

    // Total students in teacher's classes
    const studentStats = await queryOne(
      `SELECT COUNT(DISTINCT cm.id_user) as total_students
       FROM classes c
       LEFT JOIN class_members cm ON c.id_kelas = cm.id_kelas
       WHERE c.id_pengajar = ?`,
      [teacherId]
    );

    // Total quizzes created by teacher (through their classes)
    const quizStats = await queryOne(
      `SELECT COUNT(*) as total_quizzes
       FROM quizzes q
       JOIN classes c ON q.id_kelas = c.id_kelas
       WHERE c.id_pengajar = ?`,
      [teacherId]
    );

    // Total classes created by teacher
    const classStats = await queryOne(
      `SELECT COUNT(*) as total_classes
       FROM classes
       WHERE id_pengajar = ?`,
      [teacherId]
    );

    // Average score across all teacher's quizzes
    const scoreStats = await queryOne(
      `SELECT AVG(qa.skor) as average_score
       FROM quiz_attempts qa
       JOIN quizzes q ON qa.id_kuis = q.id_kuis
       JOIN classes c ON q.id_kelas = c.id_kelas
       WHERE c.id_pengajar = ? AND qa.status = 'graded'`,
      [teacherId]
    );

    res.json({
      success: true,
      data: {
        totalStudents: studentStats?.total_students || 0,
        totalQuizzes: quizStats?.total_quizzes || 0,
        totalClasses: classStats?.total_classes || 0,
        averageScore: scoreStats?.average_score || 0,
      },
    });
  } catch (error) {
    console.error('Error fetching teacher stats:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil statistik teacher',
      error: error.message,
    });
  }
}

// Get teacher's classes
export async function getTeacherClasses(req, res) {
  try {
    const teacherId = req.user.id_user;
    const { search } = req.query;

    let sql = `
      SELECT 
        c.id_kelas,
        c.nama_kelas as name,
        c.deskripsi as description,
        c.kode_kelas,
        c.created_at as createdAt,
        COUNT(DISTINCT cm.id_user) as memberCount
      FROM classes c
      LEFT JOIN class_members cm ON c.id_kelas = cm.id_kelas
      WHERE c.id_pengajar = ?
    `;
    const params = [teacherId];

    if (search) {
      sql += ` AND c.nama_kelas LIKE ?`;
      params.push(`%${search}%`);
    }

    sql += ` GROUP BY c.id_kelas ORDER BY c.created_at DESC`;

    const classes = await query(sql, params);

    res.json({
      success: true,
      data: classes,
    });
  } catch (error) {
    console.error('Error fetching teacher classes:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar kelas',
      error: error.message,
    });
  }
}

// Get teacher's quizzes
export async function getTeacherQuizzes(req, res) {
  try {
    const teacherId = req.user.id_user;
    const { search } = req.query;

    let sql = `
      SELECT 
        q.id_kuis as id,
        q.judul as title,
        q.deskripsi as description,
        q.status,
        q.durasi_menit,
        q.created_at as createdAt,
        c.nama_kelas as className,
        COUNT(DISTINCT qq.id_soal) as questionCount,
        COUNT(DISTINCT qa.id_percobaan) as attemptCount
      FROM quizzes q
      JOIN classes c ON q.id_kelas = c.id_kelas
      LEFT JOIN quiz_questions qq ON q.id_kuis = qq.id_kuis
      LEFT JOIN quiz_attempts qa ON q.id_kuis = qa.id_kuis
      WHERE c.id_pengajar = ?
    `;
    const params = [teacherId];

    if (search) {
      sql += ` AND q.judul LIKE ?`;
      params.push(`%${search}%`);
    }

    sql += ` GROUP BY q.id_kuis ORDER BY q.created_at DESC`;

    const quizzes = await query(sql, params);

    res.json({
      success: true,
      data: quizzes,
    });
  } catch (error) {
    console.error('Error fetching teacher quizzes:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar kuis',
      error: error.message,
    });
  }
}

// Create a new class
export async function createClass(req, res) {
  try {
    const teacherId = req.user.id_user;
    const { nama_kelas, deskripsi, name, description } = req.body;

    // Support both field name formats
    const namaKelas = nama_kelas || name;
    const deskripsiKelas = deskripsi || description || '';

    if (!namaKelas || !namaKelas.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Nama kelas wajib diisi',
      });
    }

    // Generate unique class code
    const kodeKelas = Math.random().toString(36).substring(2, 8).toUpperCase();

    const result = await query(
      `INSERT INTO classes (nama_kelas, deskripsi, kode_kelas, id_pengajar)
       VALUES (?, ?, ?, ?)`,
      [namaKelas.trim(), deskripsiKelas, kodeKelas, teacherId]
    );

    const newClass = {
      id_kelas: result.insertId,
      nama_kelas: namaKelas.trim(),
      deskripsi: deskripsiKelas,
      kode_kelas: kodeKelas,
      createdAt: new Date(),
    };

    res.status(201).json({
      success: true,
      message: 'Kelas berhasil dibuat',
      data: newClass,
    });
  } catch (error) {
    console.error('Error creating class:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal membuat kelas',
      error: error.message,
    });
  }
}

// Delete a class
export async function deleteClass(req, res) {
  try {
    const teacherId = req.user.id_user;
    const { id } = req.params;

    // Check if class belongs to teacher
    const classData = await queryOne(
      `SELECT id_kelas FROM classes WHERE id_kelas = ? AND id_pengajar = ?`,
      [id, teacherId]
    );

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan atau Anda tidak memiliki akses',
      });
    }

    // Delete class (cascade will handle members)
    await query(`DELETE FROM classes WHERE id_kelas = ?`, [id]);

    res.json({
      success: true,
      message: 'Kelas berhasil dihapus',
    });
  } catch (error) {
    console.error('Error deleting class:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus kelas',
      error: error.message,
    });
  }
}

// Create a new quiz
export async function createQuiz(req, res) {
  try {
    const teacherId = req.user.id_user;
    const { judul, deskripsi, id_kelas, durasi_menit, title, description, classId, durasiMenit } = req.body;

    // Support both field name formats
    const judulQuiz = judul || title;
    const deskripsiQuiz = deskripsi || description || '';
    const idKelas = id_kelas || classId;
    const durasiMenitQuiz = durasi_menit || durasiMenit || 30;

    if (!judulQuiz || !judulQuiz.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Judul kuis wajib diisi',
      });
    }

    if (!idKelas) {
      return res.status(400).json({
        success: false,
        message: 'ID kelas wajib diisi',
      });
    }

    // Verify teacher owns the class
    const classData = await queryOne(
      `SELECT id_kelas FROM classes WHERE id_kelas = ? AND id_pengajar = ?`,
      [idKelas, teacherId]
    );

    if (!classData) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kelas ini',
      });
    }

    // Set default times (now to 7 days from now)
    const now = new Date();
    const endTime = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const result = await query(
      `INSERT INTO quizzes (judul, deskripsi, id_kelas, durasi_menit, waktu_mulai, waktu_selesai, status)
       VALUES (?, ?, ?, ?, ?, ?, 'draft')`,
      [judulQuiz.trim(), deskripsiQuiz, idKelas, durasiMenitQuiz, now, endTime]
    );

    const newQuiz = {
      id_kuis: result.insertId,
      judul: judulQuiz.trim(),
      deskripsi: deskripsiQuiz,
      id_kelas: idKelas,
      status: 'draft',
      durasi_menit: durasiMenitQuiz,
      created_at: new Date(),
    };

    res.status(201).json({
      success: true,
      message: 'Kuis berhasil dibuat',
      data: newQuiz,
    });
  } catch (error) {
    console.error('Error creating quiz:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal membuat kuis',
      error: error.message,
    });
  }
}

// Import questions from Excel/CSV
export async function importQuestions(req, res) {
  try {
    const teacherId = req.user.id_user;
    const { quizId } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File Excel/CSV tidak ditemukan'
      });
    }

    if (!quizId) {
      return res.status(400).json({
        success: false,
        message: 'ID kuis wajib diisi'
      });
    }

    // Verify quiz ownership
    const quiz = await queryOne(
      `SELECT q.id_kuis, c.id_pengajar 
       FROM quizzes q
       JOIN classes c ON q.id_kelas = c.id_kelas
       WHERE q.id_kuis = ?`,
      [quizId]
    );

    if (!quiz || quiz.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kuis ini'
      });
    }

    // Parse Excel file
    const { parseQuestionFile } = await import('../utils/excelHelper.js');
    const questions = parseQuestionFile(req.file.buffer);

    // Insert questions to database
    let successCount = 0;
    let errors = [];

    for (const question of questions) {
      try {
        // Insert question
        const result = await query(
          `INSERT INTO questions (id_kuis, soal, jenis_soal, poin, pembahasan)
           VALUES (?, ?, ?, ?, ?)`,
          [quizId, question.soal, question.jenis_soal, question.poin, question.pembahasan]
        );

        const questionId = result.insertId;

        // Insert options if exists
        if (question.options && question.options.length > 0) {
          for (let i = 0; i < question.options.length; i++) {
            const option = question.options[i];
            const isCorrect = option.label_opsi === question.jawaban_benar;

            await query(
              `INSERT INTO question_options (id_soal, label_opsi, teks_opsi, is_correct, urutan)
               VALUES (?, ?, ?, ?, ?)`,
              [questionId, option.label_opsi, option.teks_opsi, isCorrect, i + 1]
            );
          }
        }

        successCount++;
      } catch (error) {
        errors.push(`Soal "${question.soal.substring(0, 50)}...": ${error.message}`);
      }
    }

    res.json({
      success: true,
      message: `${successCount} soal berhasil diimport`,
      data: {
        total: questions.length,
        success: successCount,
        failed: errors.length,
        errors: errors.length > 0 ? errors : null
      }
    });
  } catch (error) {
    console.error('Import questions error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengimport soal',
      error: error.message
    });
  }
}

// Download template Excel
export async function downloadTemplate(req, res) {
  try {
    const { generateQuestionTemplate } = await import('../utils/excelHelper.js');
    const buffer = generateQuestionTemplate();

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=Template_Import_Soal.xlsx');
    res.send(buffer);
  } catch (error) {
    console.error('Download template error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal membuat kuis',
      error: error.message,
    });
  }
}

// Delete a quiz
export async function deleteQuiz(req, res) {
  try {
    const teacherId = req.user.id_user;
    const { id } = req.params;

    // Check if quiz belongs to teacher's class
    const quizData = await queryOne(
      `SELECT q.id_kuis 
       FROM quizzes q
       JOIN classes c ON q.id_kelas = c.id_kelas
       WHERE q.id_kuis = ? AND c.id_pengajar = ?`,
      [id, teacherId]
    );

    if (!quizData) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan atau Anda tidak memiliki akses',
      });
    }

    // Delete quiz (cascade will handle quiz_questions and attempts)
    await query(`DELETE FROM quizzes WHERE id_kuis = ?`, [id]);

    res.json({
      success: true,
      message: 'Kuis berhasil dihapus',
    });
  } catch (error) {
    console.error('Error deleting quiz:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus kuis',
      error: error.message,
    });
  }
}
