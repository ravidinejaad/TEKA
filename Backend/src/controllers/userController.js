import { col } from '../database/connection.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

// Get current user profile
export async function getCurrentUser(req, res) {
  try {
    const userId = Number(req.user.id_user);

    const user = await col('users').findOne(
      { id_user: userId },
      {
        projection: {
          _id: 0,
          id_user: 1,
          nama: 1,
          email: 1,
          role: 1,
          status_aktif: 1,
          foto_profil: 1,
          created_at: 1,
        },
      }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Data user berhasil diambil',
      data: user,
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil data user',
      data: null,
    });
  }
}

// Update user profile
export async function updateProfile(req, res) {
  try {
    const userId = Number(req.user.id_user);
    const { nama, email } = req.body;

    // Check if new email already exists (if email is being changed)
    if (email) {
      const existingUser = await col('users').findOne(
        { email, id_user: { $ne: userId } },
        { projection: { id_user: 1 } }
      );

      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'Email sudah digunakan oleh pengguna lain',
          data: null,
        });
      }
    }

    const updateFields = {};
    if (nama) updateFields.nama = nama;
    if (email) updateFields.email = email;

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Tidak ada data yang diupdate',
        data: null,
      });
    }

    updateFields.updated_at = new Date();

    await col('users').updateOne(
      { id_user: userId },
      { $set: updateFields }
    );

    const updatedUser = await col('users').findOne(
      { id_user: userId },
      {
        projection: {
          _id: 0,
          id_user: 1,
          nama: 1,
          email: 1,
          role: 1,
          status_aktif: 1,
          foto_profil: 1,
          created_at: 1,
        },
      }
    );

    res.json({
      success: true,
      message: 'Profil berhasil diupdate',
      data: updatedUser,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengupdate profil',
      data: null,
    });
  }
}

// Change password
export async function changePassword(req, res) {
  try {
    const userId = Number(req.user.id_user);
    const { oldPassword, newPassword } = req.body;

    const user = await col('users').findOne(
      { id_user: userId },
      { projection: { password_hash: 1 } }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan',
        data: null,
      });
    }

    // Verify old password
    const isPasswordValid = await verifyPassword(oldPassword, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Password lama tidak sesuai',
        data: null,
      });
    }

    const hashedPassword = await hashPassword(newPassword);

    await col('users').updateOne(
      { id_user: userId },
      { $set: { password_hash: hashedPassword, updated_at: new Date() } }
    );

    res.json({
      success: true,
      message: 'Password berhasil diubah',
      data: null,
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengubah password',
      data: null,
    });
  }
}

// Get user statistics
export async function getUserStats(req, res) {
  try {
    const userId = Number(req.user.id_user);

    const user = await col('users').findOne(
      { id_user: userId },
      { projection: { created_at: 1 } }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan',
        data: null,
      });
    }

    const gradedAttempts = await col('quiz_attempts')
      .find({ id_user: userId, status: 'graded' })
      .toArray();

    const totalQuizzes = gradedAttempts.length;
    const scores = gradedAttempts
      .map((a) => a.skor)
      .filter((s) => s !== null && s !== undefined)
      .map(Number);
    const bestScore = scores.length > 0 ? Math.max(...scores) : 0;

    let averageScore = 0;
    let totalCorrect = 0;

    if (totalQuizzes > 0) {
      const attemptIds = gradedAttempts.map((a) => a.id_percobaan);
      const answers = await col('quiz_answers')
        .find({ id_percobaan: { $in: attemptIds } })
        .toArray();

      const points = answers
        .map((ans) => ans.poin)
        .filter((p) => p !== null && p !== undefined)
        .map(Number);

      if (points.length > 0) {
        const sumPoints = points.reduce((acc, p) => acc + p, 0);
        averageScore = Number((sumPoints / points.length).toFixed(2));
      }

      totalCorrect = answers.filter((ans) => ans.is_benar === true).length;
    }

    res.json({
      success: true,
      message: 'Statistik user berhasil diambil',
      data: {
        member_since: user.created_at,
        total_quizzes: totalQuizzes,
        average_score: averageScore,
        best_score: bestScore,
        total_correct: totalCorrect,
      },
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil statistik',
      data: null,
    });
  }
}

// Get all users (admin only)
export async function getAllUsers(req, res) {
  try {
    const { page = 1, limit = 10, role, status } = req.query;

    const filter = {};
    if (role) filter.role = role;
    if (status !== undefined) filter.status_aktif = status === 'true';

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 10);
    const offset = (pageNum - 1) * limitNum;

    const [total, users] = await Promise.all([
      col('users').countDocuments(filter),
      col('users')
        .find(filter, {
          projection: {
            _id: 0,
            id_user: 1,
            nama: 1,
            email: 1,
            role: 1,
            status_aktif: 1,
            created_at: 1,
          },
        })
        .sort({ id_user: 1 })
        .skip(offset)
        .limit(limitNum)
        .toArray(),
    ]);

    res.json({
      success: true,
      message: 'Daftar user berhasil diambil',
      data: {
        users,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total,
          total_pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil daftar user',
      data: null,
    });
  }
}

// Update user status (admin only)
export async function updateUserStatus(req, res) {
  try {
    const userId = Number(req.params.id);
    const { status_aktif } = req.body;

    const user = await col('users').findOne(
      { id_user: userId },
      { projection: { id_user: 1 } }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan',
        data: null,
      });
    }

    await col('users').updateOne(
      { id_user: userId },
      { $set: { status_aktif: Boolean(status_aktif), updated_at: new Date() } }
    );

    res.json({
      success: true,
      message: 'Status user berhasil diupdate',
      data: null,
    });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengupdate status user',
      data: null,
    });
  }
}
