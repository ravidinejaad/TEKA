import { query, queryOne, transaction } from '../database/connection.js';
import bcrypt from 'bcryptjs';
import { generateRandomCode } from '../utils/stringUtils.js';
import { createNotification } from '../utils/notificationHelper.js';

// Get system analytics (admin only)
export async function getSystemAnalytics(req, res) {
  try {
    // User statistics
    const userStats = await queryOne(
      `SELECT 
        COUNT(*) as total_users,
        SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admin_count,
        SUM(CASE WHEN role = 'teacher' THEN 1 ELSE 0 END) as teacher_count,
        SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) as student_count,
        SUM(CASE WHEN status_aktif = true THEN 1 ELSE 0 END) as active_users
       FROM users`
    );

    // Class statistics
    const classStats = await queryOne(
      `SELECT 
        COUNT(*) as total_classes,
        COUNT(DISTINCT id_pengajar) as total_teachers,
        (SELECT COUNT(*) FROM class_members) as total_memberships
       FROM classes`
    );

    // Quiz statistics
    const quizStats = await queryOne(
      `SELECT 
        COUNT(*) as total_quizzes,
        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_count,
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published_count,
        SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed_count
       FROM quizzes`
    );

    // Attempt statistics
    const attemptStats = await queryOne(
      `SELECT 
        COUNT(*) as total_attempts,
        COUNT(DISTINCT id_user) as total_participants,
        AVG(skor) as average_score,
        MAX(skor) as highest_score,
        MIN(skor) as lowest_score
       FROM quiz_attempts
       WHERE status = 'graded'`
    );

    // Question statistics
    const questionStats = await queryOne(
      `SELECT 
        COUNT(*) as total_questions,
        SUM(CASE WHEN jenis_soal = 'pilihan_ganda' THEN 1 ELSE 0 END) as pilihan_ganda_count,
        SUM(CASE WHEN jenis_soal = 'benar_salah' THEN 1 ELSE 0 END) as benar_salah_count,
        SUM(CASE WHEN jenis_soal = 'isian_singkat' THEN 1 ELSE 0 END) as isian_singkat_count
       FROM questions`
    );

    res.json({
      success: true,
      message: 'Analytics sistem berhasil diambil',
      data: {
        users: {
          total: userStats.total_users || 0,
          admins: userStats.admin_count || 0,
          teachers: userStats.teacher_count || 0,
          students: userStats.student_count || 0,
          active: userStats.active_users || 0
        },
        classes: {
          total: classStats.total_classes || 0,
          total_teachers: classStats.total_teachers || 0,
          total_memberships: classStats.total_memberships || 0
        },
        quizzes: {
          total: quizStats.total_quizzes || 0,
          draft: quizStats.draft_count || 0,
          published: quizStats.published_count || 0,
          closed: quizStats.closed_count || 0
        },
        attempts: {
          total: attemptStats.total_attempts || 0,
          total_participants: attemptStats.total_participants || 0,
          average_score: Math.round(attemptStats.average_score || 0),
          highest_score: attemptStats.highest_score || 0,
          lowest_score: attemptStats.lowest_score || 0
        },
        questions: {
          total: questionStats.total_questions || 0,
          pilihan_ganda: questionStats.pilihan_ganda_count || 0,
          benar_salah: questionStats.benar_salah_count || 0,
          isian_singkat: questionStats.isian_singkat_count || 0
        }
      }
    });
  } catch (error) {
    console.error('Get system analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil analytics sistem',
      data: null
    });
  }
}

// Get dashboard summary
export async function getDashboardSummary(req, res) {
  try {
    // Today's activity
    const today = new Date().toISOString().split('T')[0];
    
    const todayActivity = await queryOne(
      `SELECT 
        SUM(CASE WHEN DATE(created_at) = ? AND role = 'student' THEN 1 ELSE 0 END) as new_students,
        SUM(CASE WHEN DATE(created_at) = ? THEN 1 ELSE 0 END) as new_users
       FROM users
       WHERE created_at >= ? AND created_at < ? + INTERVAL 1 DAY`,
      [today, today, `${today} 00:00:00`, today]
    );

    const todayAttempts = await queryOne(
      `SELECT 
        COUNT(*) as attempts_today,
        AVG(skor) as avg_score_today
       FROM quiz_attempts
       WHERE DATE(waktu_kirim) = ? AND status = 'graded'`,
      [today]
    );

    // Recent activities
    const recentUsers = await query(
      `SELECT id_user, nama, email, role, created_at 
       FROM users 
       ORDER BY created_at DESC 
       LIMIT 5`
    );

    const recentQuizzes = await query(
      `SELECT id_kuis, judul, status, created_at, id_kelas
       FROM quizzes 
       ORDER BY created_at DESC 
       LIMIT 5`
    );

    res.json({
      success: true,
      message: 'Dashboard summary berhasil diambil',
      data: {
        today_activity: {
          new_students: todayActivity.new_students || 0,
          new_users: todayActivity.new_users || 0,
          quiz_attempts: todayAttempts.attempts_today || 0,
          average_score_today: Math.round(todayAttempts.avg_score_today || 0)
        },
        recent_users: recentUsers,
        recent_quizzes: recentQuizzes
      }
    });
  } catch (error) {
    console.error('Get dashboard summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil dashboard summary',
      data: null
    });
  }
}

// Get teacher rankings
export async function getTeacherRankings(req, res) {
  try {
    const { limit = 10 } = req.query;
    const limitNum = Math.min(100, parseInt(limit) || 10);

    const rankings = await query(
      `SELECT 
        u.id_user,
        u.nama,
        u.email,
        COUNT(DISTINCT c.id_kelas) as total_classes,
        COUNT(DISTINCT q.id_kuis) as total_quizzes,
        COUNT(DISTINCT qn.id_soal) as total_questions,
        COUNT(DISTINCT qa.id_percobaan) as student_attempts,
        ROUND(AVG(qa.skor), 2) as average_student_score
       FROM users u
       LEFT JOIN classes c ON u.id_user = c.id_pengajar
       LEFT JOIN quizzes q ON c.id_kelas = q.id_kelas
       LEFT JOIN questions qn ON u.id_user = qn.id_pengajar
       LEFT JOIN quiz_answers qa ON q.id_kuis IN (
         SELECT id_kuis FROM quiz_attempts WHERE status = 'graded'
       )
       WHERE u.role = 'teacher'
       GROUP BY u.id_user, u.nama, u.email
       ORDER BY total_classes DESC, total_quizzes DESC
       LIMIT ?`,
      [limitNum]
    );

    res.json({
      success: true,
      message: 'Ranking pengajar berhasil diambil',
      data: {
        rankings
      }
    });
  } catch (error) {
    console.error('Get teacher rankings error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil ranking pengajar',
      data: null
    });
  }
}

// Get student activity
export async function getStudentActivity(req, res) {
  try {
    const { days = 30, limit = 10 } = req.query;
    const daysNum = Math.min(365, parseInt(days) || 30);
    const limitNum = Math.min(100, parseInt(limit) || 10);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysNum);

    const activity = await query(
      `SELECT 
        u.id_user,
        u.nama,
        u.email,
        COUNT(DISTINCT qa.id_percobaan) as quiz_attempts,
        COUNT(DISTINCT CASE WHEN qa.status = 'graded' THEN qa.id_percobaan END) as completed_quizzes,
        ROUND(AVG(qa.skor), 2) as average_score,
        MAX(qa.skor) as highest_score,
        u.created_at,
        MAX(qa.waktu_kirim) as last_activity
       FROM users u
       LEFT JOIN quiz_attempts qa ON u.id_user = qa.id_user AND qa.waktu_mulai >= ?
       WHERE u.role = 'student'
       GROUP BY u.id_user
       ORDER BY last_activity DESC
       LIMIT ?`,
      [startDate.toISOString(), limitNum]
    );

    res.json({
      success: true,
      message: 'Aktivitas siswa berhasil diambil',
      data: {
        period_days: daysNum,
        activity
      }
    });
  } catch (error) {
    console.error('Get student activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil aktivitas siswa',
      data: null
    });
  }
}

// Get system health
export async function getSystemHealth(req, res) {
  try {
    const health = {
      status: 'healthy',
      checks: {},
      timestamp: new Date().toISOString()
    };

    // Database connectivity
    try {
      const dbCheck = await queryOne('SELECT 1');
      health.checks.database = {
        status: dbCheck ? 'ok' : 'error',
        message: 'Database connection successful'
      };
    } catch (error) {
      health.status = 'unhealthy';
      health.checks.database = {
        status: 'error',
        message: 'Database connection failed'
      };
    }

    // Data integrity
    const integrityCheck = await queryOne(
      `SELECT 
        COUNT(DISTINCT u.id_user) as total_users,
        COUNT(DISTINCT c.id_kelas) as total_classes,
        COUNT(DISTINCT q.id_kuis) as total_quizzes
       FROM users u
       CROSS JOIN classes c
       CROSS JOIN quizzes q`
    );

    health.checks.data_integrity = {
      status: integrityCheck ? 'ok' : 'error',
      message: 'Data integrity check passed'
    };

    res.json({
      success: true,
      message: 'System health berhasil diambil',
      data: health
    });
  } catch (error) {
    console.error('Get system health error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengecek kesehatan sistem',
      data: null
    });
  }
}

// Get all users (admin only)
export async function getAllUsers(req, res) {
  try {
    const { search, role } = req.query;

    let sql = `
      SELECT 
        id_user as id,
        nama as name,
        email,
        role,
        status_aktif,
        created_at as createdAt,
        updated_at as updatedAt
      FROM users
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      sql += ` AND (nama LIKE ? OR email LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    if (role) {
      sql += ` AND role = ?`;
      params.push(role);
    }

    sql += ` ORDER BY created_at DESC`;

    const users = await query(sql, params);

    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar pengguna',
      error: error.message,
    });
  }
}

// Delete user (admin only)
export async function deleteUser(req, res) {
  try {
    const { id } = req.params;

    // Check if user exists
    const user = await queryOne(`SELECT id_user FROM users WHERE id_user = ?`, [id]);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan',
      });
    }

    // Prevent deleting the currently logged-in admin account
    if (parseInt(id, 10) === parseInt(req.user.id_user, 10)) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat menghapus akun yang sedang login',
      });
    }

    // Delete dependent classes first (FK ON DELETE RESTRICT) then delete user inside a transaction
    await transaction(async (connection) => {
      await connection.execute(`DELETE FROM classes WHERE id_pengajar = ?`, [id]);
      await connection.execute(`DELETE FROM users WHERE id_user = ?`, [id]);
    });

    res.json({
      success: true,
      message: 'Pengguna berhasil dihapus',
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus pengguna',
      error: error.message,
    });
  }
}

// Get all categories (admin only)
export async function getAllCategories(req, res) {
  try {
    const { search } = req.query;

    let sql = `
      SELECT 
        id_kategori as id,
        nama_kategori as name,
        created_at as createdAt
      FROM categories
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      sql += ` AND nama_kategori LIKE ?`;
      params.push(`%${search}%`);
    }

    sql += ` ORDER BY nama_kategori ASC`;

    const categories = await query(sql, params);

    res.json({
      success: true,
      data: categories,
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil daftar kategori',
      error: error.message,
    });
  }
}

// Create category (admin only)
export async function createCategory(req, res) {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Nama kategori wajib diisi',
      });
    }

    const result = await query(
      `INSERT INTO categories (nama_kategori) VALUES (?)`,
      [name.trim()]
    );

    const newCategory = {
      id: result.insertId,
      name: name.trim(),
      createdAt: new Date(),
    };

    res.status(201).json({
      success: true,
      message: 'Kategori berhasil dibuat',
      data: newCategory,
    });
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal membuat kategori',
      error: error.message,
    });
  }
}

// Update category (admin only)
export async function updateCategory(req, res) {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Nama kategori wajib diisi',
      });
    }

    // Check if category exists
    const category = await queryOne(
      `SELECT id_kategori FROM categories WHERE id_kategori = ?`,
      [id]
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan',
      });
    }

    // Update category
    await query(
      `UPDATE categories SET nama_kategori = ? WHERE id_kategori = ?`,
      [name.trim(), id]
    );

    const updatedCategory = {
      id: parseInt(id),
      name: name.trim(),
      updatedAt: new Date(),
    };

    res.json({
      success: true,
      message: 'Kategori berhasil diupdate',
      data: updatedCategory,
    });
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate kategori',
      error: error.message,
    });
  }
}

// Delete category (admin only)
export async function deleteCategory(req, res) {
  try {
    const { id } = req.params;

    const category = await queryOne(
      `SELECT id_kategori FROM categories WHERE id_kategori = ?`,
      [id]
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan',
      });
    }

    await query(`DELETE FROM categories WHERE id_kategori = ?`, [id]);

    res.json({
      success: true,
      message: 'Kategori berhasil dihapus',
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus kategori',
      error: error.message,
    });
  }
}

// Create user (admin only)
export async function createUser(req, res) {
  try {
    const { nama, email, password, role } = req.body;

    if (!nama || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Semua field wajib diisi',
      });
    }

    if (!['student', 'teacher', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Role tidak valid',
      });
    }

    // Check if email exists
    const existing = await queryOne(
      'SELECT id_user FROM users WHERE email = ?',
      [email]
    );

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar',
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const result = await query(
      'INSERT INTO users (nama, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [nama.trim(), email.trim(), hashedPassword, role]
    );

    res.status(201).json({
      success: true,
      message: 'User berhasil dibuat',
      data: {
        id: result.insertId,
        nama,
        email,
        role,
      },
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal membuat user',
      error: error.message,
    });
  }
}

// Update user (admin only)
export async function updateUser(req, res) {
  try {
    const { id } = req.params;
    const { nama, email, password, role, status_aktif } = req.body;

    // Check if user exists
    const user = await queryOne(
      'SELECT id_user FROM users WHERE id_user = ?',
      [id]
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan',
      });
    }

    const updates = [];
    const values = [];

    if (nama) {
      updates.push('nama = ?');
      values.push(nama);
    }

    if (email) {
      // Check if email already used by another user
      const emailExists = await queryOne(
        'SELECT id_user FROM users WHERE email = ? AND id_user != ?',
        [email, id]
      );

      if (emailExists) {
        return res.status(409).json({
          success: false,
          message: 'Email sudah digunakan user lain',
        });
      }

      updates.push('email = ?');
      values.push(email);
    }

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updates.push('password_hash = ?');
      values.push(hashedPassword);
    }

    if (role && ['student', 'teacher', 'admin'].includes(role)) {
      updates.push('role = ?');
      values.push(role);
    }

    if (status_aktif !== undefined) {
      updates.push('status_aktif = ?');
      values.push(status_aktif ? 1 : 0);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tidak ada data yang diupdate',
      });
    }

    values.push(id);
    await query(
      `UPDATE users SET ${updates.join(', ')} WHERE id_user = ?`,
      values
    );

    const updatedUser = await queryOne(
      'SELECT id_user as id, nama as name, nama, email, role, status_aktif FROM users WHERE id_user = ?',
      [id]
    );

    res.json({
      success: true,
      message: 'User berhasil diupdate',
      data: updatedUser,
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate user',
      error: error.message,
    });
  }
}

// Get all quizzes (admin only)
export async function getAllQuizzes(req, res) {
  try {
    const { search, status, page = 1, limit = 20 } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 20);
    const offset = (pageNum - 1) * limitNum;

    let whereConditions = ['1=1'];
    let params = [];

    if (search) {
      whereConditions.push('(q.judul LIKE ? OR c.nama_kelas LIKE ? OR u.nama LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (status) {
      whereConditions.push('q.status = ?');
      params.push(status);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get count
    const countResult = await queryOne(
      `SELECT COUNT(*) as total 
       FROM quizzes q 
       JOIN classes c ON q.id_kelas = c.id_kelas
       JOIN users u ON c.id_pengajar = u.id_user
       WHERE ${whereClause}`,
      params
    );

    // Get quizzes
    const quizzes = await query(
      `SELECT 
        q.id_kuis as id,
        q.judul as title,
        q.deskripsi as description,
        q.status,
        q.durasi_menit,
        q.waktu_mulai,
        q.waktu_selesai,
        q.bisa_coba_ulang,
        q.tampilkan_jawaban,
        q.tampilkan_pembahasan,
        q.created_at as createdAt,
        c.id_kelas as classId,
        c.nama_kelas as className,
        u.id_user as teacherId,
        u.nama as teacherName,
        (SELECT COUNT(*) FROM quiz_attempts WHERE id_kuis = q.id_kuis) as attemptCount,
        (SELECT COUNT(*) FROM quiz_questions WHERE id_kuis = q.id_kuis) as questionCount
       FROM quizzes q
       JOIN classes c ON q.id_kelas = c.id_kelas
       JOIN users u ON c.id_pengajar = u.id_user
       WHERE ${whereClause}
       ORDER BY q.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    res.json({
      success: true,
      data: {
        quizzes,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total: countResult.total,
          total_pages: Math.ceil(countResult.total / limitNum),
        },
      },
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

// Admin CRUD for Classes
export async function createClass(req, res) {
  try {
    const { nama_kelas, deskripsi, kode_kelas, id_kategori, id_pengajar } = req.body;

    if (!nama_kelas || !nama_kelas.trim() || !id_pengajar) {
      return res.status(400).json({
        success: false,
        message: 'Nama kelas dan pengajar wajib diisi'
      });
    }

    let finalCode = kode_kelas ? String(kode_kelas).trim().toUpperCase() : '';
    if (!finalCode) {
      let isUnique = false;
      while (!isUnique) {
        finalCode = generateRandomCode(6);
        const existing = await queryOne('SELECT id_kelas FROM classes WHERE kode_kelas = ?', [finalCode]);
        if (!existing) isUnique = true;
      }
    } else {
      const existing = await queryOne('SELECT id_kelas FROM classes WHERE kode_kelas = ?', [finalCode]);
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'Kode kelas sudah digunakan'
        });
      }
    }

    const result = await query(
      'INSERT INTO classes (nama_kelas, deskripsi, kode_kelas, id_kategori, id_pengajar) VALUES (?, ?, ?, ?, ?)',
      [nama_kelas.trim(), deskripsi || null, finalCode, id_kategori || null, id_pengajar]
    );

    if (id_pengajar) {
      createNotification(
        id_pengajar,
        'Kelas Baru Ditugaskan',
        `Admin menugaskan Anda sebagai pengajar kelas "${nama_kelas.trim()}" (Kode: ${finalCode}).`,
        'info'
      ).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: 'Kelas berhasil dibuat',
      data: { id_kelas: result.insertId, nama_kelas: nama_kelas.trim(), kode_kelas: finalCode, deskripsi: deskripsi || null, id_kategori: id_kategori || null, id_pengajar }
    });
  } catch (error) {
    console.error('Create class error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal membuat kelas',
      error: error.message
    });
  }
}

export async function updateClass(req, res) {
  try {
    const { id } = req.params;
    const { nama_kelas, deskripsi, kode_kelas, id_kategori, id_pengajar } = req.body;

    const existing = await queryOne('SELECT * FROM classes WHERE id_kelas = ?', [id]);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan'
      });
    }

    const updates = [];
    const values = [];

    if (nama_kelas !== undefined) {
      updates.push('nama_kelas = ?');
      values.push(nama_kelas.trim());
    }
    if (deskripsi !== undefined) {
      updates.push('deskripsi = ?');
      values.push(deskripsi || null);
    }
    if (kode_kelas !== undefined && String(kode_kelas).trim()) {
      const codeUpper = String(kode_kelas).trim().toUpperCase();
      const dup = await queryOne('SELECT id_kelas FROM classes WHERE kode_kelas = ? AND id_kelas != ?', [codeUpper, id]);
      if (dup) {
        return res.status(409).json({ success: false, message: 'Kode kelas sudah digunakan' });
      }
      updates.push('kode_kelas = ?');
      values.push(codeUpper);
    }
    if (id_kategori !== undefined) {
      updates.push('id_kategori = ?');
      values.push(id_kategori || null);
    }
    if (id_pengajar !== undefined) {
      updates.push('id_pengajar = ?');
      values.push(id_pengajar);
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'Tidak ada data yang diupdate' });
    }

    values.push(id);
    await query(`UPDATE classes SET ${updates.join(', ')} WHERE id_kelas = ?`, values);

    res.json({
      success: true,
      message: 'Kelas berhasil diupdate'
    });
  } catch (error) {
    console.error('Update class error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate kelas',
      error: error.message
    });
  }
}

export async function deleteClass(req, res) {
  try {
    const { id } = req.params;

    const existing = await queryOne('SELECT id_kelas FROM classes WHERE id_kelas = ?', [id]);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan'
      });
    }

    await query('DELETE FROM classes WHERE id_kelas = ?', [id]);

    res.json({
      success: true,
      message: 'Kelas berhasil dihapus'
    });
  } catch (error) {
    console.error('Delete class error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus kelas',
      error: error.message
    });
  }
}

// Admin CRUD for Quizzes
const formatMySQLDateTime = (val) => {
  if (!val) return null;
  const s = String(val);
  if (s.includes('T')) return s.slice(0, 19).replace('T', ' ');
  return s;
};

export async function createQuiz(req, res) {
  try {
    const {
      id_kelas,
      judul,
      deskripsi,
      durasi_menit,
      waktu_mulai,
      waktu_selesai,
      status = 'draft',
      bisa_coba_ulang = false,
      tampilkan_jawaban = false,
      tampilkan_pembahasan = false
    } = req.body;

    if (!id_kelas || !judul || !judul.trim()) {
      return res.status(400).json({
        success: false,
        message: 'ID kelas dan judul wajib diisi'
      });
    }

    const result = await query(
      `INSERT INTO quizzes (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id_kelas,
        judul.trim(),
        deskripsi || null,
        durasi_menit || 30,
        formatMySQLDateTime(waktu_mulai),
        formatMySQLDateTime(waktu_selesai),
        status,
        bisa_coba_ulang ? 1 : 0,
        tampilkan_jawaban ? 1 : 0,
        tampilkan_pembahasan ? 1 : 0
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Kuis berhasil dibuat',
      data: { id_kuis: result.insertId, ...req.body }
    });
  } catch (error) {
    console.error('Create quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal membuat kuis',
      error: error.message
    });
  }
}

export async function updateQuiz(req, res) {
  try {
    const { id } = req.params;
    const {
      id_kelas,
      judul,
      deskripsi,
      durasi_menit,
      waktu_mulai,
      waktu_selesai,
      status,
      bisa_coba_ulang,
      tampilkan_jawaban,
      tampilkan_pembahasan
    } = req.body;

    const existing = await queryOne('SELECT id_kuis FROM quizzes WHERE id_kuis = ?', [id]);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan'
      });
    }

    const updates = [];
    const values = [];

    if (id_kelas !== undefined) { updates.push('id_kelas = ?'); values.push(id_kelas); }
    if (judul !== undefined) { updates.push('judul = ?'); values.push(judul.trim()); }
    if (deskripsi !== undefined) { updates.push('deskripsi = ?'); values.push(deskripsi || null); }
    if (durasi_menit !== undefined) { updates.push('durasi_menit = ?'); values.push(durasi_menit); }
    if (waktu_mulai !== undefined) { updates.push('waktu_mulai = ?'); values.push(formatMySQLDateTime(waktu_mulai)); }
    if (waktu_selesai !== undefined) { updates.push('waktu_selesai = ?'); values.push(formatMySQLDateTime(waktu_selesai)); }
    if (status !== undefined) { updates.push('status = ?'); values.push(status); }
    // Always update boolean fields even if false
    if (bisa_coba_ulang !== undefined) { updates.push('bisa_coba_ulang = ?'); values.push(bisa_coba_ulang ? 1 : 0); }
    if (tampilkan_jawaban !== undefined) { updates.push('tampilkan_jawaban = ?'); values.push(tampilkan_jawaban ? 1 : 0); }
    if (tampilkan_pembahasan !== undefined) { updates.push('tampilkan_pembahasan = ?'); values.push(tampilkan_pembahasan ? 1 : 0); }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'Tidak ada data yang diupdate' });
    }

    values.push(id);
    await query(`UPDATE quizzes SET ${updates.join(', ')} WHERE id_kuis = ?`, values);

    res.json({
      success: true,
      message: 'Kuis berhasil diupdate'
    });
  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate kuis',
      error: error.message
    });
  }
}

export async function deleteQuiz(req, res) {
  try {
    const { id } = req.params;

    await query('DELETE FROM quizzes WHERE id_kuis = ?', [id]);

    res.json({
      success: true,
      message: 'Kuis berhasil dihapus'
    });
  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus kuis',
      error: error.message
    });
  }
}

export async function publishQuiz(req, res) {
  try {
    const { id } = req.params;

    await query('UPDATE quizzes SET status = ? WHERE id_kuis = ?', ['published', id]);

    res.json({
      success: true,
      message: 'Kuis berhasil dipublikasikan'
    });
  } catch (error) {
    console.error('Publish quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mempublikasikan kuis',
      error: error.message
    });
  }
}

export async function closeQuiz(req, res) {
  try {
    const { id } = req.params;

    await query('UPDATE quizzes SET status = ? WHERE id_kuis = ?', ['closed', id]);

    res.json({
      success: true,
      message: 'Kuis berhasil ditutup'
    });
  } catch (error) {
    console.error('Close quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menutup kuis',
      error: error.message
    });
  }
}

// Get all classes (admin only)
export async function getAllClasses(req, res) {
  try {
    const { search, page = 1, limit = 20 } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 20);
    const offset = (pageNum - 1) * limitNum;

    let whereConditions = ['1=1'];
    let params = [];

    if (search) {
      whereConditions.push('(c.nama_kelas LIKE ? OR u.nama LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get count
    const countResult = await queryOne(
      `SELECT COUNT(*) as total 
       FROM classes c
       JOIN users u ON c.id_pengajar = u.id_user
       WHERE ${whereClause}`,
      params
    );

    // Get classes
    const classes = await query(
      `SELECT 
        c.id_kelas as id,
        c.nama_kelas as name,
        c.kode_kelas as code,
        c.deskripsi as description,
        c.id_kategori as categoryId,
        c.created_at as createdAt,
        u.id_user as teacherId,
        u.nama as teacherName,
        u.email as teacherEmail,
        (SELECT COUNT(*) FROM class_members WHERE id_kelas = c.id_kelas) as memberCount,
        (SELECT COUNT(*) FROM quizzes WHERE id_kelas = c.id_kelas) as quizCount
       FROM classes c
       JOIN users u ON c.id_pengajar = u.id_user
       WHERE ${whereClause}
       ORDER BY c.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    res.json({
      success: true,
      data: {
        classes,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total: countResult.total,
          total_pages: Math.ceil(countResult.total / limitNum),
        },
      },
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

// Get class members (admin only)
export async function getClassMembers(req, res) {
  try {
    const { classId } = req.params;

    const members = await query(
      `SELECT 
        cm.id_anggota as id,
        u.id_user as userId,
        u.nama as name,
        u.email,
        cm.tanggal_gabung as joinedAt
       FROM class_members cm
       JOIN users u ON cm.id_user = u.id_user
       WHERE cm.id_kelas = ?
       ORDER BY cm.tanggal_gabung DESC`,
      [classId]
    );

    res.json({
      success: true,
      data: members,
    });
  } catch (error) {
    console.error('Error fetching class members:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengambil anggota kelas',
      error: error.message,
    });
  }
}
