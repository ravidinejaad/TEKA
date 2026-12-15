import { query, queryOne, transaction } from '../database/connection.js';
import { generateRandomCode } from '../utils/stringUtils.js';
import { notifyQuizPublished, notifyAllAdmins } from '../utils/notificationHelper.js';
import multer from 'multer';
import { parseQuestionFile, generateQuestionTemplate } from '../utils/excelHelper.js';

// Multer config for Excel upload
const storage = multer.memoryStorage();
export const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
        file.mimetype === 'application/vnd.ms-excel') {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files allowed'));
    }
  }
});

// Get teacher statistics
export async function getTeacherStats(req, res) {
  try {
    const teacherId = req.user.id_user;

    const studentStats = await queryOne(
      `SELECT COUNT(DISTINCT cm.id_user) as total_students
       FROM classes c
       LEFT JOIN class_members cm ON c.id_kelas = cm.id_kelas
       WHERE c.id_pengajar = ?`,
      [teacherId]
    );

    const quizStats = await queryOne(
      `SELECT COUNT(*) as total_quizzes
       FROM quizzes q
       JOIN classes c ON q.id_kelas = c.id_kelas
       WHERE c.id_pengajar = ?`,
      [teacherId]
    );

    const classStats = await queryOne(
      `SELECT COUNT(*) as total_classes
       FROM classes
       WHERE id_pengajar = ?`,
      [teacherId]
    );

    const publishedStats = await queryOne(
      `SELECT COUNT(*) as published_quizzes
       FROM quizzes q
       JOIN classes c ON q.id_kelas = c.id_kelas
       WHERE c.id_pengajar = ? AND q.status = 'published'`,
      [teacherId]
    );

    const scoreStats = await queryOne(
      `SELECT COUNT(qa.id_percobaan) as total_attempts, AVG(qa.skor) as average_score
       FROM quiz_attempts qa
       JOIN quizzes q ON qa.id_kuis = q.id_kuis
       JOIN classes c ON q.id_kelas = c.id_kelas
       WHERE c.id_pengajar = ? AND qa.status IN ('submitted', 'graded')`,
      [teacherId]
    );

    // Recent student quiz attempts in teacher's classes
    const recentQuizAttempts = await query(
      `SELECT qa.id_percobaan, qa.id_kuis, qa.skor, qa.status,
              COALESCE(qa.waktu_kirim, qa.waktu_mulai) as event_time,
              q.judul as quiz_title, c.id_kelas, c.nama_kelas,
              u.id_user, u.nama as student_name
       FROM quiz_attempts qa
       JOIN quizzes q ON qa.id_kuis = q.id_kuis
       JOIN classes c ON q.id_kelas = c.id_kelas
       JOIN users u ON qa.id_user = u.id_user
       WHERE c.id_pengajar = ? AND qa.status IN ('submitted', 'graded')
       ORDER BY COALESCE(qa.waktu_kirim, qa.waktu_mulai) DESC
       LIMIT 10`,
      [teacherId]
    );

    // Recent student class joins in teacher's classes
    const recentClassJoins = await query(
      `SELECT cm.id_anggota, cm.tanggal_gabung as event_time,
              c.id_kelas, c.nama_kelas,
              u.id_user, u.nama as student_name
       FROM class_members cm
       JOIN classes c ON cm.id_kelas = c.id_kelas
       JOIN users u ON cm.id_user = u.id_user
       WHERE c.id_pengajar = ?
       ORDER BY cm.tanggal_gabung DESC
       LIMIT 10`,
      [teacherId]
    );

    const recentActivities = [
      ...recentQuizAttempts.map((row) => ({
        id: `quiz-${row.id_percobaan}`,
        type: 'quiz',
        quizId: row.id_kuis,
        classId: row.id_kelas,
        attemptId: row.id_percobaan,
        title: row.quiz_title,
        className: row.nama_kelas,
        studentName: row.student_name,
        timestamp: row.event_time,
        score: row.skor !== null && row.skor !== undefined ? Number(row.skor) : null,
        attemptStatus: row.status,
        status: row.skor !== null && Number(row.skor) >= 70 ? 'passed' : 'completed',
      })),
      ...recentClassJoins.map((row) => ({
        id: `join-${row.id_anggota}`,
        type: 'join',
        classId: row.id_kelas,
        title: `Bergabung ke kelas ${row.nama_kelas}`,
        className: row.nama_kelas,
        studentName: row.student_name,
        timestamp: row.event_time,
        score: null,
        status: 'joined',
      })),
    ]
      .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0))
      .slice(0, 10);

    // Average score per student across teacher's classes
    const studentAverages = await query(
      `SELECT u.id_user as id, u.nama as name,
              COUNT(DISTINCT qa.id_percobaan) as totalAttempts,
              ROUND(AVG(qa.skor), 1) as average
       FROM quiz_attempts qa
       JOIN quizzes q ON qa.id_kuis = q.id_kuis
       JOIN classes c ON q.id_kelas = c.id_kelas
       JOIN users u ON qa.id_user = u.id_user
       WHERE c.id_pengajar = ? AND qa.status IN ('submitted', 'graded') AND qa.skor IS NOT NULL
       GROUP BY u.id_user, u.nama
       ORDER BY average DESC
       LIMIT 8`,
      [teacherId]
    );

    res.json({
      success: true,
      data: {
        totalStudents: Number(studentStats?.total_students || 0),
        totalQuizzes: Number(quizStats?.total_quizzes || 0),
        publishedQuizzes: Number(publishedStats?.published_quizzes || 0),
        totalClasses: Number(classStats?.total_classes || 0),
        totalAttempts: Number(scoreStats?.total_attempts || 0),
        averageScore: Number(scoreStats?.average_score || 0),
        recentActivities,
        studentAverages: studentAverages.map((s) => ({
          id: s.id,
          name: s.name,
          totalAttempts: Number(s.totalAttempts || 0),
          average: Number(s.average || 0),
        })),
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

// Get teacher's classes with quizzes
export async function getTeacherClasses(req, res) {
  try {
    const teacherId = req.user.id_user;

    const classes = await query(
      `SELECT 
        c.id_kelas,
        c.nama_kelas,
        c.kode_kelas,
        c.deskripsi,
        c.created_at,
        (SELECT COUNT(*) FROM class_members WHERE id_kelas = c.id_kelas) as jumlah_anggota
       FROM classes c
       WHERE c.id_pengajar = ?
       ORDER BY c.created_at DESC`,
      [teacherId]
    );

    console.log('Teacher Classes Raw:', JSON.stringify(classes, null, 2));

    for (let cls of classes) {
      const quizzes = await query(
        `SELECT 
          q.id_kuis,
          q.judul,
          q.deskripsi,
          q.durasi_menit,
          q.waktu_mulai,
          q.waktu_selesai,
          q.status,
          q.bisa_coba_ulang,
          q.tampilkan_jawaban,
          q.tampilkan_pembahasan,
          q.created_at,
          COUNT(DISTINCT qq.id_soal) as jumlah_soal
         FROM quizzes q
         LEFT JOIN quiz_questions qq ON q.id_kuis = qq.id_kuis
         WHERE q.id_kelas = ?
         GROUP BY q.id_kuis
         ORDER BY q.created_at DESC`,
        [cls.id_kelas]
      );
      cls.quizzes = quizzes;
    }

    res.json({
      success: true,
      data: { classes }
    });
  } catch (error) {
    console.error('Error fetching classes:', error);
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

    const quizzes = await query(
      `SELECT 
        q.id_kuis,
        q.id_kelas,
        q.judul,
        q.deskripsi,
        q.status,
        q.durasi_menit,
        q.waktu_mulai,
        q.waktu_selesai,
        q.bisa_coba_ulang,
        q.tampilkan_jawaban,
        q.tampilkan_pembahasan,
        q.memerlukan_kode,
        q.kode_akses,
        q.acak_soal,
        q.acak_opsi,
        q.batas_keluar,
        q.created_at,
        c.nama_kelas,
        COUNT(DISTINCT qq.id_soal) as jumlah_soal,
        COUNT(DISTINCT qq.id_soal) as questionCount,
        (SELECT COUNT(*) FROM quiz_attempts WHERE id_kuis = q.id_kuis AND status IN ('submitted', 'graded')) as attemptCount,
        (SELECT COUNT(*) FROM quiz_attempts WHERE id_kuis = q.id_kuis AND status IN ('submitted', 'graded')) as total_attempts,
        (SELECT COALESCE(ROUND(AVG(skor), 1), 0) FROM quiz_attempts WHERE id_kuis = q.id_kuis AND status IN ('submitted', 'graded') AND skor IS NOT NULL) as average_score
       FROM quizzes q
       JOIN classes c ON q.id_kelas = c.id_kelas
       LEFT JOIN quiz_questions qq ON q.id_kuis = qq.id_kuis
       WHERE c.id_pengajar = ?
       GROUP BY q.id_kuis
       ORDER BY q.created_at DESC`,
      [teacherId]
    );

    res.json({
      success: true,
      data: { quizzes }
    });
  } catch (error) {
    console.error('Error fetching quizzes:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar kuis',
      error: error.message,
    });
  }
}

// Create class
export async function createClass(req, res) {
  try {
    const teacherId = req.user.id_user;
    const { nama_kelas, deskripsi } = req.body;

    if (!nama_kelas || !nama_kelas.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Nama kelas wajib diisi',
      });
    }

    let kode_kelas;
    let isUnique = false;
    while (!isUnique) {
      kode_kelas = generateRandomCode(6);
      const existing = await queryOne(
        'SELECT id_kelas FROM classes WHERE kode_kelas = ?',
        [kode_kelas]
      );
      if (!existing) isUnique = true;
    }

    const result = await query(
      'INSERT INTO classes (id_pengajar, nama_kelas, kode_kelas, deskripsi) VALUES (?, ?, ?, ?)',
      [teacherId, nama_kelas.trim(), kode_kelas, deskripsi || null]
    );

    res.status(201).json({
      success: true,
      message: 'Kelas berhasil dibuat',
      data: {
        id_kelas: result.insertId,
        nama_kelas: nama_kelas.trim(),
        kode_kelas,
        deskripsi: deskripsi || null,
      },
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

// Delete class
export async function deleteClass(req, res) {
  try {
    const teacherId = req.user.id_user;
    const { id } = req.params;

    const classData = await queryOne(
      'SELECT id_kelas FROM classes WHERE id_kelas = ? AND id_pengajar = ?',
      [id, teacherId]
    );

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan atau Anda tidak memiliki akses',
      });
    }

    await query('DELETE FROM classes WHERE id_kelas = ?', [id]);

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

// Create quiz with questions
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
      batas_keluar,
      questions
    } = req.body;

    // Convert datetime-local to MySQL format
    const formatDateTime = (dateStr) => {
      if (!dateStr) return null;
      return String(dateStr).slice(0, 19).replace('T', ' ');
    };

    const classData = await queryOne(
      'SELECT id_pengajar FROM classes WHERE id_kelas = ?',
      [id_kelas]
    );

    if (!classData || classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kelas ini',
      });
    }

    const finalKodeAkses = memerlukan_kode
      ? (kode_akses && String(kode_akses).trim() ? String(kode_akses).trim().toUpperCase() : generateRandomCode(6))
      : null;

    const parsedBatasKeluar =
      batas_keluar === null
        ? null
        : batas_keluar !== undefined && batas_keluar !== '' && !Number.isNaN(parseInt(batas_keluar, 10))
        ? Math.max(0, parseInt(batas_keluar, 10))
        : 3;

    const quizId = await transaction(async (connection) => {
      const [quizResult] = await connection.execute(
        `INSERT INTO quizzes 
         (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, 
          status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan,
          memerlukan_kode, kode_akses, acak_soal, acak_opsi, batas_keluar) 
         VALUES (?, ?, ?, ?, ?, ?, 'published', ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id_kelas,
          judul,
          deskripsi || null,
          durasi_menit || 30,
          formatDateTime(waktu_mulai),
          formatDateTime(waktu_selesai),
          bisa_coba_ulang ? 1 : 0,
          tampilkan_jawaban ? 1 : 0,
          tampilkan_pembahasan ? 1 : 0,
          memerlukan_kode ? 1 : 0,
          finalKodeAkses,
          acak_soal ? 1 : 0,
          acak_opsi ? 1 : 0,
          parsedBatasKeluar
        ]
      );

      const newQuizId = quizResult.insertId;

      if (questions && questions.length > 0) {
        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];

          // Normalize essay type (use essai, teacher grades manually)
          let jenisSoal = q.jenis_soal || 'pilihan_ganda';
          if (jenisSoal === 'esai' || jenisSoal === 'isian_singkat') jenisSoal = 'essai';

          // Ensure kunci_jawaban not null
          let kunciJawaban = q.kunci_jawaban || '';
          if (!kunciJawaban) kunciJawaban = '-';

          const [questionResult] = await connection.execute(
            `INSERT INTO questions 
             (id_pengajar, pertanyaan, jenis_soal, kunci_jawaban, pembahasan) 
             VALUES (?, ?, ?, ?, ?)`,
            [
              teacherId,
              q.pertanyaan,
              jenisSoal,
              kunciJawaban,
              q.pembahasan || null
            ]
          );

          const questionId = questionResult.insertId;

          if ((jenisSoal === 'pilihan_ganda' || jenisSoal === 'pilihan_ganda_multiple') && q.options) {
            for (let j = 0; j < q.options.length; j++) {
              const opt = q.options[j];
              await connection.execute(
                'INSERT INTO question_options (id_soal, label_opsi, teks_opsi, urutan) VALUES (?, ?, ?, ?)',
                [questionId, opt.label, opt.teks, j + 1]
              );
            }
          }

          await connection.execute(
            'INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES (?, ?, ?, ?)',
            [newQuizId, questionId, q.bobot || 1.0, q.urutan || (i + 1)]
          );
        }
      }

      return newQuizId;
    });

    try {
      await notifyQuizPublished(quizId);
      await notifyAllAdmins(
        'Kuis Baru Dibuat',
        `Pengajar baru saja membuat kuis "${judul}".`,
        'info'
      );
    } catch (notifError) {
      console.error('Notification error:', notifError);
    }

    res.status(201).json({
      success: true,
      message: 'Kuis berhasil dibuat',
      data: { id_kuis: quizId }
    });
  } catch (error) {
    console.error('Create quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal membuat kuis',
      error: error.message,
    });
  }
}

// Delete quiz
export async function deleteQuiz(req, res) {
  try {
    const teacherId = req.user.id_user;
    const { id } = req.params;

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

    await query('DELETE FROM quizzes WHERE id_kuis = ?', [id]);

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

// Import questions from Excel
export async function importQuestions(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File Excel tidak ditemukan'
      });
    }

    const questions = await parseQuestionFile(req.file.buffer);

    res.json({
      success: true,
      message: `Berhasil membaca ${questions.length} soal dari Excel`,
      data: { questions }
    });
  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengimport soal',
      error: error.message
    });
  }
}

// Download Excel template
export async function downloadTemplate(req, res) {
  try {
    const buffer = generateQuestionTemplate();

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=Template_Import_Soal.xlsx');
    res.send(buffer);
  } catch (error) {
    console.error('Download template error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal membuat template',
      error: error.message,
    });
  }
}
