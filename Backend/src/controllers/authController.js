import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { col, getNextSequence, escapeRegex } from '../database/connection.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { generateToken, generateRefreshToken } from '../middleware/auth.js';
import { sendPasswordResetEmail } from '../utils/email.js';
import { notifyAllAdmins } from '../utils/notificationHelper.js';

// Register
export async function register(req, res) {
  try {
    const { nama, email, password } = req.body;

    // Check if email already exists
    const existingUser = await col('users').findOne(
      { email },
      { projection: { id_user: 1 } }
    );

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar',
        data: null,
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);
    const userId = await getNextSequence('users');
    const now = new Date();

    // Insert user
    await col('users').insertOne({
      id_user: userId,
      nama,
      email,
      password_hash: hashedPassword,
      role: 'student',
      status_aktif: true,
      foto_profil: null,
      created_at: now,
      updated_at: now,
    });

    // Notify admins when a new student registers (non-blocking)
    notifyAllAdmins(
      'Pengguna Baru Mendaftar',
      `${nama} (${email}) telah mendaftar sebagai pelajar.`,
      'info'
    ).catch(() => {});

    // Generate tokens
    const token = generateToken(userId, email, 'student');
    const refreshToken = generateRefreshToken(userId, email, 'student');

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil',
      data: {
        id_user: userId,
        nama,
        email,
        role: 'student',
        token,
        refreshToken,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat registrasi',
      data: null,
    });
  }
}

// Login
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await col('users').findOne(
      { email },
      { projection: { id_user: 1, nama: 1, email: 1, password_hash: 1, role: 1, status_aktif: 1 } }
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah',
        data: null,
      });
    }

    // Check if user is active
    if (!user.status_aktif) {
      return res.status(401).json({
        success: false,
        message: 'Akun Anda telah dinonaktifkan',
        data: null,
      });
    }

    // Verify password
    const isPasswordValid = await verifyPassword(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah',
        data: null,
      });
    }

    // Generate tokens
    const token = generateToken(user.id_user, user.email, user.role);
    const refreshToken = generateRefreshToken(user.id_user, user.email, user.role);

    res.json({
      success: true,
      message: 'Login berhasil',
      data: {
        id_user: user.id_user,
        nama: user.nama,
        email: user.email,
        role: user.role,
        token,
        refreshToken,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat login',
      data: null,
    });
  }
}

// Logout (client-side token removal, no server action needed)
export async function logout(req, res) {
  res.json({
    success: true,
    message: 'Logout berhasil',
    data: null,
  });
}

// Refresh Token
export async function refreshToken(req, res) {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token diperlukan',
        data: null,
      });
    }

    // Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

    // Generate new token
    const newToken = generateToken(decoded.id_user, decoded.email, decoded.role);

    res.json({
      success: true,
      message: 'Token berhasil diperbarui',
      data: {
        token: newToken,
      },
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(401).json({
      success: false,
      message: 'Refresh token tidak valid',
      data: null,
    });
  }
}

// Forgot Password - Request reset token
export async function forgotPassword(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email wajib diisi',
        data: null,
      });
    }

    const normalizedEmail = String(email || '').trim().toLowerCase();

    // Find user by email (case-insensitive)
    const user = await col('users').findOne(
      { email: { $regex: `^\\s*${escapeRegex(normalizedEmail)}\\s*$`, $options: 'i' } },
      { projection: { id_user: 1, nama: 1, email: 1 } }
    );

    // Always return success (security: don't reveal if email exists when SMTP is active)
    if (!user) {
      return res.json({
        success: true,
        message: 'Jika email terdaftar, instruksi reset password telah diproses.',
        data: null,
      });
    }

    // Generate reset token (random 32 bytes hex)
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    // Token expires in 1 hour
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    const now = new Date();

    // Upsert reset token (equivalent to ON DUPLICATE KEY UPDATE on id_user)
    const existingToken = await col('password_reset_tokens').findOne(
      { id_user: user.id_user },
      { projection: { id: 1 } }
    );

    if (existingToken) {
      await col('password_reset_tokens').updateOne(
        { id_user: user.id_user },
        {
          $set: {
            token_hash: resetTokenHash,
            expires_at: expiresAt,
            used: false,
            created_at: now,
          },
        }
      );
    } else {
      const id = await getNextSequence('password_reset_tokens');
      await col('password_reset_tokens').insertOne({
        id,
        id_user: user.id_user,
        token_hash: resetTokenHash,
        expires_at: expiresAt,
        used: false,
        created_at: now,
      });
    }

    const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
    let emailSent = false;

    if (hasSmtp) {
      try {
        await sendPasswordResetEmail(user.email, resetToken, user.nama);
        emailSent = true;
      } catch (emailError) {
        console.error('Email sending failed:', emailError);
      }
    } else {
      console.log(`[Password Reset] Token untuk ${user.email}: /reset-password?token=${resetToken}`);
    }

    res.json({
      success: true,
      message: emailSent
        ? 'Link reset password telah dikirim ke email Anda.'
        : 'Link reset password berhasil dibuat. Silakan lanjutkan untuk mengatur ulang kata sandi.',
      data: !emailSent
        ? {
            resetToken,
            resetUrl: `/reset-password?token=${resetToken}`,
          }
        : null,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat memproses permintaan',
      data: null,
    });
  }
}

// Reset Password - Using token from email
export async function resetPassword(req, res) {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Token dan password baru wajib diisi',
        data: null,
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password minimal 6 karakter',
        data: null,
      });
    }

    // Hash the token to match database
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Find valid token
    const tokenDoc = await col('password_reset_tokens').findOne({
      token_hash: tokenHash,
      used: false,
    });

    if (!tokenDoc) {
      return res.status(400).json({
        success: false,
        message: 'Token reset tidak valid atau sudah digunakan',
        data: null,
      });
    }

    const userDoc = await col('users').findOne(
      { id_user: tokenDoc.id_user },
      { projection: { id_user: 1, email: 1, nama: 1 } }
    );

    if (!userDoc) {
      return res.status(400).json({
        success: false,
        message: 'Token reset tidak valid atau sudah digunakan',
        data: null,
      });
    }

    // Check if token expired
    if (new Date() > new Date(tokenDoc.expires_at)) {
      return res.status(400).json({
        success: false,
        message: 'Token reset sudah kadaluarsa. Silakan minta reset password baru',
        data: null,
      });
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password and mark token as used
    await col('users').updateOne(
      { id_user: tokenDoc.id_user },
      { $set: { password_hash: hashedPassword, updated_at: new Date() } }
    );

    await col('password_reset_tokens').updateOne(
      { token_hash: tokenHash },
      { $set: { used: true } }
    );

    res.json({
      success: true,
      message: 'Password berhasil direset. Silakan login dengan password baru',
      data: null,
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mereset password',
      data: null,
    });
  }
}
