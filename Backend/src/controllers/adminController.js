import bcrypt from 'bcryptjs';
import { col, getDb, getNextSequence, transaction, escapeRegex } from '../database/connection.js';
import { deleteClassCascade, deleteQuizCascade, deleteUserCascade } from '../database/cascadeHelper.js';
import { generateRandomCode } from '../utils/stringUtils.js';
import { createNotification } from '../utils/notificationHelper.js';

// Get system analytics (admin only)
export async function getSystemAnalytics(req, res) {
  try {
    const [users, classes, totalMemberships, quizzes, gradedAttempts, questions] = await Promise.all([
      col('users').find({}, { projection: { role: 1, status_aktif: 1 } }).toArray(),
      col('classes').find({}, { projection: { id_pengajar: 1 } }).toArray(),
      col('class_members').countDocuments(),
      col('quizzes').find({}, { projection: { status: 1 } }).toArray(),
      col('quiz_attempts').find({ status: 'graded' }, { projection: { id_user: 1, skor: 1 } }).toArray(),
      col('questions').find({}, { projection: { jenis_soal: 1 } }).toArray(),
    ]);

    const scores = gradedAttempts
      .map((a) => a.skor)
      .filter((s) => s !== null && s !== undefined)
      .map(Number);
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

    res.json({
      success: true,
      message: 'Analytics sistem berhasil diambil',
      data: {
        users: {
          total: users.length,
          admins: users.filter((u) => u.role === 'admin').length,
          teachers: users.filter((u) => u.role === 'teacher').length,
          students: users.filter((u) => u.role === 'student').length,
          active: users.filter((u) => Boolean(u.status_aktif)).length,
        },
        classes: {
          total: classes.length,
          total_teachers: new Set(classes.map((c) => c.id_pengajar)).size,
          total_memberships: totalMemberships,
        },
        quizzes: {
          total: quizzes.length,
          draft: quizzes.filter((q) => q.status === 'draft').length,
          published: quizzes.filter((q) => q.status === 'published').length,
          closed: quizzes.filter((q) => q.status === 'closed').length,
        },
        attempts: {
          total: gradedAttempts.length,
          total_participants: new Set(gradedAttempts.map((a) => a.id_user)).size,
          average_score: Math.round(avgScore),
          highest_score: scores.length > 0 ? Math.max(...scores) : 0,
          lowest_score: scores.length > 0 ? Math.min(...scores) : 0,
        },
        questions: {
          total: questions.length,
          pilihan_ganda: questions.filter((q) => q.jenis_soal === 'pilihan_ganda').length,
          benar_salah: questions.filter((q) => q.jenis_soal === 'benar_salah').length,
          isian_singkat: questions.filter((q) => q.jenis_soal === 'isian_singkat').length,
        },
      },
    });
  } catch (error) {
    console.error('Get system analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil analytics sistem',
      data: null,
    });
  }
}

// Get dashboard summary
export async function getDashboardSummary(req, res) {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);

    const [todayUsers, todayAttempts, recentUsers, recentQuizzes] = await Promise.all([
      col('users')
        .find({ created_at: { $gte: startOfToday, $lt: endOfToday } }, { projection: { role: 1 } })
        .toArray(),
      col('quiz_attempts')
        .find({ waktu_kirim: { $gte: startOfToday, $lt: endOfToday }, status: 'graded' })
        .toArray(),
      col('users')
        .find({}, { projection: { _id: 0, id_user: 1, nama: 1, email: 1, role: 1, created_at: 1 } })
        .sort({ created_at: -1 })
        .limit(5)
        .toArray(),
      col('quizzes')
        .find({}, { projection: { _id: 0, id_kuis: 1, judul: 1, status: 1, created_at: 1, id_kelas: 1 } })
        .sort({ created_at: -1 })
        .limit(5)
        .toArray(),
    ]);

    const todayScores = todayAttempts
      .map((a) => a.skor)
      .filter((s) => s !== null && s !== undefined)
      .map(Number);
    const avgScoreToday =
      todayScores.length > 0 ? todayScores.reduce((a, b) => a + b, 0) / todayScores.length : 0;

    res.json({
      success: true,
      message: 'Dashboard summary berhasil diambil',
      data: {
        today_activity: {
          new_students: todayUsers.filter((u) => u.role === 'student').length,
          new_users: todayUsers.length,
          quiz_attempts: todayAttempts.length,
          average_score_today: Math.round(avgScoreToday),
        },
        recent_users: recentUsers,
        recent_quizzes: recentQuizzes,
      },
    });
  } catch (error) {
    console.error('Get dashboard summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil dashboard summary',
      data: null,
    });
  }
}

// Get teacher rankings
export async function getTeacherRankings(req, res) {
  try {
    const limitNum = Math.min(100, parseInt(req.query.limit || 10, 10) || 10);

    const [teachers, classes, quizzes, questions, gradedAttempts] = await Promise.all([
      col('users').find({ role: 'teacher' }).toArray(),
      col('classes').find().toArray(),
      col('quizzes').find().toArray(),
      col('questions').find({}, { projection: { id_pengajar: 1 } }).toArray(),
      col('quiz_attempts').find({ status: 'graded' }).toArray(),
    ]);

    const classByTeacher = new Map();
    const classTeacherMap = new Map();
    for (const c of classes) {
      if (!classByTeacher.has(c.id_pengajar)) classByTeacher.set(c.id_pengajar, []);
      classByTeacher.get(c.id_pengajar).push(c.id_kelas);
      classTeacherMap.set(c.id_kelas, c.id_pengajar);
    }

    const quizCountByTeacher = new Map();
    const quizTeacherMap = new Map();
    for (const q of quizzes) {
      const tid = classTeacherMap.get(q.id_kelas);
      if (tid !== undefined) {
        quizCountByTeacher.set(tid, (quizCountByTeacher.get(tid) || 0) + 1);
        quizTeacherMap.set(q.id_kuis, tid);
      }
    }

    const questionCountByTeacher = new Map();
    for (const qn of questions) {
      questionCountByTeacher.set(qn.id_pengajar, (questionCountByTeacher.get(qn.id_pengajar) || 0) + 1);
    }

    const attemptsByTeacher = new Map();
    for (const att of gradedAttempts) {
      const tid = quizTeacherMap.get(att.id_kuis);
      if (tid !== undefined) {
        if (!attemptsByTeacher.has(tid)) attemptsByTeacher.set(tid, []);
        attemptsByTeacher.get(tid).push(att);
      }
    }

    const rankings = teachers
      .map((t) => {
        const totalClasses = (classByTeacher.get(t.id_user) || []).length;
        const totalQuizzes = quizCountByTeacher.get(t.id_user) || 0;
        const totalQuestions = questionCountByTeacher.get(t.id_user) || 0;
        const atts = attemptsByTeacher.get(t.id_user) || [];
        const scores = atts.map((a) => a.skor).filter((s) => s !== null && s !== undefined).map(Number);
        const avgScore =
          scores.length > 0
            ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2))
            : null;

        return {
          id_user: t.id_user,
          nama: t.nama,
          email: t.email,
          total_classes: totalClasses,
          total_quizzes: totalQuizzes,
          total_questions: totalQuestions,
          student_attempts: atts.length,
          average_student_score: avgScore,
        };
      })
      .sort((a, b) => {
        if (b.total_classes !== a.total_classes) return b.total_classes - a.total_classes;
        return b.total_quizzes - a.total_quizzes;
      })
      .slice(0, limitNum);

    res.json({
      success: true,
      message: 'Ranking pengajar berhasil diambil',
      data: { rankings },
    });
  } catch (error) {
    console.error('Get teacher rankings error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil ranking pengajar',
      data: null,
    });
  }
}

// Get student activity
export async function getStudentActivity(req, res) {
  try {
    const daysNum = Math.min(365, parseInt(req.query.days || 30, 10) || 30);
    const limitNum = Math.min(100, parseInt(req.query.limit || 10, 10) || 10);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysNum);

    const [students, recentAttempts] = await Promise.all([
      col('users').find({ role: 'student' }).toArray(),
      col('quiz_attempts').find({ waktu_mulai: { $gte: startDate } }).toArray(),
    ]);

    const attemptsByStudent = new Map();
    for (const att of recentAttempts) {
      if (!attemptsByStudent.has(att.id_user)) attemptsByStudent.set(att.id_user, []);
      attemptsByStudent.get(att.id_user).push(att);
    }

    const activity = students
      .map((u) => {
        const atts = attemptsByStudent.get(u.id_user) || [];
        const graded = atts.filter((a) => a.status === 'graded');
        const scores = atts.map((a) => a.skor).filter((s) => s !== null && s !== undefined).map(Number);
        const submitTimes = atts
          .map((a) => a.waktu_kirim)
          .filter(Boolean)
          .map((d) => new Date(d).getTime());

        return {
          id_user: u.id_user,
          nama: u.nama,
          email: u.email,
          quiz_attempts: atts.length,
          completed_quizzes: graded.length,
          average_score:
            scores.length > 0
              ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2))
              : null,
          highest_score: scores.length > 0 ? Math.max(...scores) : null,
          created_at: u.created_at,
          last_activity: submitTimes.length > 0 ? new Date(Math.max(...submitTimes)) : null,
        };
      })
      .sort((a, b) => {
        const tA = a.last_activity ? new Date(a.last_activity).getTime() : 0;
        const tB = b.last_activity ? new Date(b.last_activity).getTime() : 0;
        return tB - tA;
      })
      .slice(0, limitNum);

    res.json({
      success: true,
      message: 'Aktivitas siswa berhasil diambil',
      data: {
        period_days: daysNum,
        activity,
      },
    });
  } catch (error) {
    console.error('Get student activity error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil aktivitas siswa',
      data: null,
    });
  }
}

// Get system health
export async function getSystemHealth(req, res) {
  try {
    const health = {
      status: 'healthy',
      checks: {},
      timestamp: new Date().toISOString(),
    };

    try {
      const pingResult = await getDb().command({ ping: 1 });
      health.checks.database = {
        status: pingResult?.ok === 1 ? 'ok' : 'error',
        message: 'Database connection successful',
      };
    } catch {
      health.status = 'unhealthy';
      health.checks.database = {
        status: 'error',
        message: 'Database connection failed',
      };
    }

    const [totalUsers, totalClasses, totalQuizzes] = await Promise.all([
      col('users').countDocuments(),
      col('classes').countDocuments(),
      col('quizzes').countDocuments(),
    ]);

    health.checks.data_integrity = {
      status: totalUsers >= 0 && totalClasses >= 0 && totalQuizzes >= 0 ? 'ok' : 'error',
      message: 'Data integrity check passed',
    };

    res.json({
      success: true,
      message: 'System health berhasil diambil',
      data: health,
    });
  } catch (error) {
    console.error('Get system health error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengecek kesehatan sistem',
      data: null,
    });
  }
}

// Get all users (admin only)
export async function getAllUsers(req, res) {
  try {
    const { search, role } = req.query;

    const filter = {};
    if (search) {
      const rx = { $regex: escapeRegex(search), $options: 'i' };
      filter.$or = [{ nama: rx }, { email: rx }];
    }
    if (role) {
      filter.role = role;
    }

    const docs = await col('users').find(filter).sort({ created_at: -1 }).toArray();
    const users = docs.map((u) => ({
      id: u.id_user,
      name: u.nama,
      email: u.email,
      role: u.role,
      status_aktif: u.status_aktif,
      createdAt: u.created_at,
      updatedAt: u.updated_at,
    }));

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
    const userId = Number(req.params.id);

    const user = await col('users').findOne(
      { id_user: userId },
      { projection: { id_user: 1 } }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Pengguna tidak ditemukan',
      });
    }

    if (userId === Number(req.user.id_user)) {
      return res.status(400).json({
        success: false,
        message: 'Tidak dapat menghapus akun yang sedang login',
      });
    }

    await transaction(async (session) => {
      const teacherClasses = await col('classes')
        .find({ id_pengajar: userId }, { projection: { id_kelas: 1 }, session })
        .toArray();
      for (const cls of teacherClasses) {
        await deleteClassCascade(cls.id_kelas, session);
      }
      await deleteUserCascade(userId, session);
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

    const filter = {};
    if (search) {
      filter.nama_kategori = { $regex: escapeRegex(search), $options: 'i' };
    }

    const docs = await col('categories')
      .find(filter)
      .sort({ nama_kategori: 1 })
      .toArray();

    const categories = docs.map((c) => ({
      id: c.id_kategori,
      name: c.nama_kategori,
      createdAt: c.created_at,
    }));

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

    const trimmedName = name.trim();
    const existing = await col('categories').findOne({ nama_kategori: trimmedName });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Kategori sudah ada',
      });
    }

    const id_kategori = await getNextSequence('categories');
    const createdAt = new Date();

    await col('categories').insertOne({
      id_kategori,
      nama_kategori: trimmedName,
      deskripsi: null,
      created_at: createdAt,
    });

    res.status(201).json({
      success: true,
      message: 'Kategori berhasil dibuat',
      data: {
        id: id_kategori,
        name: trimmedName,
        createdAt,
      },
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
    const categoryId = Number(req.params.id);
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Nama kategori wajib diisi',
      });
    }

    const category = await col('categories').findOne({ id_kategori: categoryId });
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan',
      });
    }

    const trimmedName = name.trim();
    await col('categories').updateOne(
      { id_kategori: categoryId },
      { $set: { nama_kategori: trimmedName } }
    );

    res.json({
      success: true,
      message: 'Kategori berhasil diupdate',
      data: {
        id: categoryId,
        name: trimmedName,
        updatedAt: new Date(),
      },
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
    const categoryId = Number(req.params.id);

    const category = await col('categories').findOne({ id_kategori: categoryId });
    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan',
      });
    }

    await col('classes').updateMany(
      { id_kategori: categoryId },
      { $set: { id_kategori: null, updated_at: new Date() } }
    );
    await col('categories').deleteOne({ id_kategori: categoryId });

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

    const trimmedEmail = email.trim();
    const existing = await col('users').findOne(
      { email: trimmedEmail },
      { projection: { id_user: 1 } }
    );

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const id_user = await getNextSequence('users');
    const now = new Date();

    await col('users').insertOne({
      id_user,
      nama: nama.trim(),
      email: trimmedEmail,
      password_hash: hashedPassword,
      role,
      status_aktif: true,
      foto_profil: null,
      created_at: now,
      updated_at: now,
    });

    res.status(201).json({
      success: true,
      message: 'User berhasil dibuat',
      data: {
        id: id_user,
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
    const userId = Number(req.params.id);
    const { nama, email, password, role, status_aktif } = req.body;

    const user = await col('users').findOne(
      { id_user: userId },
      { projection: { id_user: 1 } }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan',
      });
    }

    const updateFields = {};
    if (nama) updateFields.nama = nama;

    if (email) {
      const emailExists = await col('users').findOne(
        { email, id_user: { $ne: userId } },
        { projection: { id_user: 1 } }
      );
      if (emailExists) {
        return res.status(409).json({
          success: false,
          message: 'Email sudah digunakan user lain',
        });
      }
      updateFields.email = email;
    }

    if (password) {
      updateFields.password_hash = await bcrypt.hash(password, 10);
    }

    if (role && ['student', 'teacher', 'admin'].includes(role)) {
      updateFields.role = role;
    }

    if (status_aktif !== undefined) {
      updateFields.status_aktif = Boolean(status_aktif);
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tidak ada data yang diupdate',
      });
    }

    updateFields.updated_at = new Date();
    await col('users').updateOne({ id_user: userId }, { $set: updateFields });

    const doc = await col('users').findOne({ id_user: userId });

    res.json({
      success: true,
      message: 'User berhasil diupdate',
      data: {
        id: doc.id_user,
        name: doc.nama,
        nama: doc.nama,
        email: doc.email,
        role: doc.role,
        status_aktif: doc.status_aktif,
      },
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

    const quizFilter = {};
    if (status) quizFilter.status = status;

    const [allQuizzes, classes, users] = await Promise.all([
      col('quizzes').find(quizFilter).sort({ created_at: -1 }).toArray(),
      col('classes').find({}, { projection: { id_kelas: 1, nama_kelas: 1, id_pengajar: 1 } }).toArray(),
      col('users').find({}, { projection: { id_user: 1, nama: 1 } }).toArray(),
    ]);

    const classMap = new Map(classes.map((c) => [c.id_kelas, c]));
    const userMap = new Map(users.map((u) => [u.id_user, u]));

    let joined = allQuizzes
      .map((q) => {
        const cls = classMap.get(q.id_kelas);
        if (!cls) return null;
        const teacher = userMap.get(cls.id_pengajar);
        if (!teacher) return null;
        return { quiz: q, cls, teacher };
      })
      .filter(Boolean);

    if (search) {
      const s = String(search).toLowerCase();
      joined = joined.filter(
        ({ quiz, cls, teacher }) =>
          (quiz.judul || '').toLowerCase().includes(s) ||
          (cls.nama_kelas || '').toLowerCase().includes(s) ||
          (teacher.nama || '').toLowerCase().includes(s)
      );
    }

    const total = joined.length;
    const paged = joined.slice(offset, offset + limitNum);
    const pagedQuizIds = paged.map(({ quiz }) => quiz.id_kuis);

    const [attCounts, qqCounts] =
      pagedQuizIds.length === 0
        ? [[], []]
        : await Promise.all([
            col('quiz_attempts')
              .aggregate([
                { $match: { id_kuis: { $in: pagedQuizIds } } },
                { $group: { _id: '$id_kuis', count: { $sum: 1 } } },
              ])
              .toArray(),
            col('quiz_questions')
              .aggregate([
                { $match: { id_kuis: { $in: pagedQuizIds } } },
                { $group: { _id: '$id_kuis', count: { $sum: 1 } } },
              ])
              .toArray(),
          ]);

    const attMap = new Map(attCounts.map((c) => [c._id, c.count]));
    const qqMap = new Map(qqCounts.map((c) => [c._id, c.count]));

    const quizzes = paged.map(({ quiz, cls, teacher }) => ({
      id: quiz.id_kuis,
      title: quiz.judul,
      description: quiz.deskripsi,
      status: quiz.status,
      durasi_menit: quiz.durasi_menit,
      waktu_mulai: quiz.waktu_mulai,
      waktu_selesai: quiz.waktu_selesai,
      bisa_coba_ulang: quiz.bisa_coba_ulang,
      tampilkan_jawaban: quiz.tampilkan_jawaban,
      tampilkan_pembahasan: quiz.tampilkan_pembahasan,
      createdAt: quiz.created_at,
      classId: cls.id_kelas,
      className: cls.nama_kelas,
      teacherId: teacher.id_user,
      teacherName: teacher.nama,
      attemptCount: attMap.get(quiz.id_kuis) || 0,
      questionCount: qqMap.get(quiz.id_kuis) || 0,
    }));

    res.json({
      success: true,
      data: {
        quizzes,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total,
          total_pages: Math.ceil(total / limitNum),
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
        message: 'Nama kelas dan pengajar wajib diisi',
      });
    }

    let finalCode = kode_kelas ? String(kode_kelas).trim().toUpperCase() : '';
    if (!finalCode) {
      let isUnique = false;
      while (!isUnique) {
        finalCode = generateRandomCode(6);
        const existing = await col('classes').findOne({ kode_kelas: finalCode });
        if (!existing) isUnique = true;
      }
    } else {
      const existing = await col('classes').findOne({ kode_kelas: finalCode });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'Kode kelas sudah digunakan',
        });
      }
    }

    const id_kelas = await getNextSequence('classes');
    const teacherId = Number(id_pengajar);
    const categoryId = id_kategori ? Number(id_kategori) : null;
    const now = new Date();

    await col('classes').insertOne({
      id_kelas,
      id_pengajar: teacherId,
      nama_kelas: nama_kelas.trim(),
      kode_kelas: finalCode,
      deskripsi: deskripsi || null,
      id_kategori: categoryId,
      created_at: now,
      updated_at: now,
    });

    if (teacherId) {
      createNotification(
        teacherId,
        'Kelas Baru Ditugaskan',
        `Admin menugaskan Anda sebagai pengajar kelas "${nama_kelas.trim()}" (Kode: ${finalCode}).`,
        'info'
      ).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: 'Kelas berhasil dibuat',
      data: {
        id_kelas,
        nama_kelas: nama_kelas.trim(),
        kode_kelas: finalCode,
        deskripsi: deskripsi || null,
        id_kategori: categoryId,
        id_pengajar: teacherId,
      },
    });
  } catch (error) {
    console.error('Create class error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal membuat kelas',
      error: error.message,
    });
  }
}

export async function updateClass(req, res) {
  try {
    const classId = Number(req.params.id);
    const { nama_kelas, deskripsi, kode_kelas, id_kategori, id_pengajar } = req.body;

    const existing = await col('classes').findOne({ id_kelas: classId });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan',
      });
    }

    const updateFields = {};
    if (nama_kelas !== undefined) updateFields.nama_kelas = nama_kelas.trim();
    if (deskripsi !== undefined) updateFields.deskripsi = deskripsi || null;

    if (kode_kelas !== undefined && String(kode_kelas).trim()) {
      const codeUpper = String(kode_kelas).trim().toUpperCase();
      const dup = await col('classes').findOne({
        kode_kelas: codeUpper,
        id_kelas: { $ne: classId },
      });
      if (dup) {
        return res.status(409).json({ success: false, message: 'Kode kelas sudah digunakan' });
      }
      updateFields.kode_kelas = codeUpper;
    }

    if (id_kategori !== undefined) updateFields.id_kategori = id_kategori ? Number(id_kategori) : null;
    if (id_pengajar !== undefined) updateFields.id_pengajar = Number(id_pengajar);

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ success: false, message: 'Tidak ada data yang diupdate' });
    }

    updateFields.updated_at = new Date();
    await col('classes').updateOne({ id_kelas: classId }, { $set: updateFields });

    res.json({
      success: true,
      message: 'Kelas berhasil diupdate',
    });
  } catch (error) {
    console.error('Update class error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate kelas',
      error: error.message,
    });
  }
}

export async function deleteClass(req, res) {
  try {
    const classId = Number(req.params.id);

    const existing = await col('classes').findOne({ id_kelas: classId });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan',
      });
    }

    await transaction(async (session) => {
      await deleteClassCascade(classId, session);
    });

    res.json({
      success: true,
      message: 'Kelas berhasil dihapus',
    });
  } catch (error) {
    console.error('Delete class error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus kelas',
      error: error.message,
    });
  }
}

// Admin CRUD for Quizzes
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
      tampilkan_pembahasan = false,
    } = req.body;

    if (!id_kelas || !judul || !judul.trim()) {
      return res.status(400).json({
        success: false,
        message: 'ID kelas dan judul wajib diisi',
      });
    }

    const id_kuis = await getNextSequence('quizzes');
    const now = new Date();

    await col('quizzes').insertOne({
      id_kuis,
      id_kelas: Number(id_kelas),
      judul: judul.trim(),
      deskripsi: deskripsi || null,
      durasi_menit: Number(durasi_menit) || 30,
      waktu_mulai: waktu_mulai ? new Date(waktu_mulai) : now,
      waktu_selesai: waktu_selesai ? new Date(waktu_selesai) : now,
      status,
      kode_akses: null,
      memerlukan_kode: false,
      bisa_coba_ulang: Boolean(bisa_coba_ulang),
      tampilkan_jawaban: Boolean(tampilkan_jawaban),
      tampilkan_pembahasan: Boolean(tampilkan_pembahasan),
      acak_soal: false,
      acak_opsi: false,
      batas_keluar: 3,
      created_at: now,
      updated_at: now,
    });

    res.status(201).json({
      success: true,
      message: 'Kuis berhasil dibuat',
      data: { id_kuis, ...req.body },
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

export async function updateQuiz(req, res) {
  try {
    const quizId = Number(req.params.id);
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
      tampilkan_pembahasan,
    } = req.body;

    const existing = await col('quizzes').findOne({ id_kuis: quizId });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
      });
    }

    const updateFields = {};
    if (id_kelas !== undefined) updateFields.id_kelas = Number(id_kelas);
    if (judul !== undefined) updateFields.judul = judul.trim();
    if (deskripsi !== undefined) updateFields.deskripsi = deskripsi || null;
    if (durasi_menit !== undefined) updateFields.durasi_menit = Number(durasi_menit);
    if (waktu_mulai !== undefined) updateFields.waktu_mulai = waktu_mulai ? new Date(waktu_mulai) : null;
    if (waktu_selesai !== undefined) updateFields.waktu_selesai = waktu_selesai ? new Date(waktu_selesai) : null;
    if (status !== undefined) updateFields.status = status;
    if (bisa_coba_ulang !== undefined) updateFields.bisa_coba_ulang = Boolean(bisa_coba_ulang);
    if (tampilkan_jawaban !== undefined) updateFields.tampilkan_jawaban = Boolean(tampilkan_jawaban);
    if (tampilkan_pembahasan !== undefined) updateFields.tampilkan_pembahasan = Boolean(tampilkan_pembahasan);

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ success: false, message: 'Tidak ada data yang diupdate' });
    }

    updateFields.updated_at = new Date();
    await col('quizzes').updateOne({ id_kuis: quizId }, { $set: updateFields });

    res.json({
      success: true,
      message: 'Kuis berhasil diupdate',
    });
  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mengupdate kuis',
      error: error.message,
    });
  }
}

export async function deleteQuiz(req, res) {
  try {
    const quizId = Number(req.params.id);

    await transaction(async (session) => {
      await deleteQuizCascade(quizId, session);
    });

    res.json({
      success: true,
      message: 'Kuis berhasil dihapus',
    });
  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menghapus kuis',
      error: error.message,
    });
  }
}

export async function publishQuiz(req, res) {
  try {
    const quizId = Number(req.params.id);

    await col('quizzes').updateOne(
      { id_kuis: quizId },
      { $set: { status: 'published', updated_at: new Date() } }
    );

    res.json({
      success: true,
      message: 'Kuis berhasil dipublikasikan',
    });
  } catch (error) {
    console.error('Publish quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal mempublikasikan kuis',
      error: error.message,
    });
  }
}

export async function closeQuiz(req, res) {
  try {
    const quizId = Number(req.params.id);

    await col('quizzes').updateOne(
      { id_kuis: quizId },
      { $set: { status: 'closed', updated_at: new Date() } }
    );

    res.json({
      success: true,
      message: 'Kuis berhasil ditutup',
    });
  } catch (error) {
    console.error('Close quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Gagal menutup kuis',
      error: error.message,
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

    const [allClasses, users] = await Promise.all([
      col('classes').find().sort({ created_at: -1 }).toArray(),
      col('users').find({}, { projection: { id_user: 1, nama: 1, email: 1 } }).toArray(),
    ]);

    const userMap = new Map(users.map((u) => [u.id_user, u]));

    let joined = allClasses
      .map((c) => {
        const teacher = userMap.get(c.id_pengajar);
        if (!teacher) return null;
        return { cls: c, teacher };
      })
      .filter(Boolean);

    if (search) {
      const s = String(search).toLowerCase();
      joined = joined.filter(
        ({ cls, teacher }) =>
          (cls.nama_kelas || '').toLowerCase().includes(s) ||
          (teacher.nama || '').toLowerCase().includes(s)
      );
    }

    const total = joined.length;
    const paged = joined.slice(offset, offset + limitNum);
    const pagedClassIds = paged.map(({ cls }) => cls.id_kelas);

    const [memberCounts, quizCounts] =
      pagedClassIds.length === 0
        ? [[], []]
        : await Promise.all([
            col('class_members')
              .aggregate([
                { $match: { id_kelas: { $in: pagedClassIds } } },
                { $group: { _id: '$id_kelas', count: { $sum: 1 } } },
              ])
              .toArray(),
            col('quizzes')
              .aggregate([
                { $match: { id_kelas: { $in: pagedClassIds } } },
                { $group: { _id: '$id_kelas', count: { $sum: 1 } } },
              ])
              .toArray(),
          ]);

    const memMap = new Map(memberCounts.map((c) => [c._id, c.count]));
    const qzMap = new Map(quizCounts.map((c) => [c._id, c.count]));

    const classes = paged.map(({ cls, teacher }) => ({
      id: cls.id_kelas,
      name: cls.nama_kelas,
      code: cls.kode_kelas,
      description: cls.deskripsi,
      categoryId: cls.id_kategori,
      createdAt: cls.created_at,
      teacherId: teacher.id_user,
      teacherName: teacher.nama,
      teacherEmail: teacher.email,
      memberCount: memMap.get(cls.id_kelas) || 0,
      quizCount: qzMap.get(cls.id_kelas) || 0,
    }));

    res.json({
      success: true,
      data: {
        classes,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total,
          total_pages: Math.ceil(total / limitNum),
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
    const classId = Number(req.params.classId);

    const memberDocs = await col('class_members')
      .find({ id_kelas: classId })
      .sort({ tanggal_gabung: -1 })
      .toArray();

    const userIds = memberDocs.map((m) => m.id_user);
    const users = userIds.length
      ? await col('users').find({ id_user: { $in: userIds } }, { projection: { id_user: 1, nama: 1, email: 1 } }).toArray()
      : [];
    const userMap = new Map(users.map((u) => [u.id_user, u]));

    const members = memberDocs
      .map((m) => {
        const u = userMap.get(m.id_user);
        if (!u) return null;
        return {
          id: m.id_anggota,
          userId: u.id_user,
          name: u.nama,
          email: u.email,
          joinedAt: m.tanggal_gabung,
        };
      })
      .filter(Boolean);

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
