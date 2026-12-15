import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { query, queryOne } from '../database/connection.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { generateToken, generateRefreshToken } from '../middleware/auth.js';
import { sendPasswordResetEmail } from '../utils/email.js';
import { notifyAllAdmins } from '../utils/notificationHelper.js';

// Register
export async function register(req, res) {
  try {
    const { nama, email, password } = req.body;

    // Check if email already exists
    const existingUser = await queryOne(
      'SELECT id_user FROM users WHERE email = ?',
      [email]
    );

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email sudah terdaftar',
        data: null
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Insert user
    const result = await query(
      'INSERT INTO users (nama, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [nama, email, hashedPassword, 'student']
    );

    const userId = result.insertId;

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
        refreshToken
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat registrasi',
      data: null
    });
  }
}

// Login
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await queryOne(
      'SELECT id_user, nama, email, password_hash, role, status_aktif FROM users WHERE email = ?',
      [email]
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah',
        data: null
      });
    }

    // Check if user is active
    if (!user.status_aktif) {
      return res.status(401).json({
        success: false,
        message: 'Akun Anda telah dinonaktifkan',
        data: null
      });
    }

    // Verify password
    const isPasswordValid = await verifyPassword(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password salah',
        data: null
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
        refreshToken
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat login',
      data: null
    });
  }
}

// Logout (client-side token removal, no server action needed)
export async function logout(req, res) {
  res.json({
    success: true,
    message: 'Logout berhasil',
    data: null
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
        data: null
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
        token: newToken
      }
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(401).json({
      success: false,
      message: 'Refresh token tidak valid',
      data: null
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
        data: null
      });
    }

    const normalizedEmail = String(email || '').trim().toLowerCase();

    // Find user by email
    const user = await queryOne(
      'SELECT id_user, nama, email FROM users WHERE LOWER(TRIM(email)) = ?',
      [normalizedEmail]
    );

    // Always return success (security: don't reveal if email exists when SMTP is active)
    if (!user) {
      return res.json({
        success: true,
        message: 'Jika email terdaftar, instruksi reset password telah diproses.',
        data: null
      });
    }

    // Generate reset token (random 32 bytes hex)
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
    
    // Token expires in 1 hour
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    // Store reset token in database
    await query(
      `INSERT INTO password_reset_tokens (id_user, token_hash, expires_at, used) 
       VALUES (?, ?, ?, FALSE)
       ON DUPLICATE KEY UPDATE 
       token_hash = VALUES(token_hash), 
       expires_at = VALUES(expires_at), 
       used = FALSE`,
      [user.id_user, resetTokenHash, expiresAt]
    );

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
        : null
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat memproses permintaan',
      data: null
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
        data: null
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password minimal 6 karakter',
        data: null
      });
    }

    // Hash the token to match database
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    // Find valid token
    const resetRecord = await queryOne(
      `SELECT prt.id_user, prt.expires_at, prt.used, u.email, u.nama 
       FROM password_reset_tokens prt
       JOIN users u ON prt.id_user = u.id_user
       WHERE prt.token_hash = ? AND prt.used = FALSE`,
      [tokenHash]
    );

    if (!resetRecord) {
      return res.status(400).json({
        success: false,
        message: 'Token reset tidak valid atau sudah digunakan',
        data: null
      });
    }

    // Check if token expired
    if (new Date() > new Date(resetRecord.expires_at)) {
      return res.status(400).json({
        success: false,
        message: 'Token reset sudah kadaluarsa. Silakan minta reset password baru',
        data: null
      });
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password and mark token as used
    await query(
      'UPDATE users SET password_hash = ? WHERE id_user = ?',
      [hashedPassword, resetRecord.id_user]
    );

    await query(
      'UPDATE password_reset_tokens SET used = TRUE WHERE token_hash = ?',
      [tokenHash]
    );

    res.json({
      success: true,
      message: 'Password berhasil direset. Silakan login dengan password baru',
      data: null
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mereset password',
      data: null
    });
  }
}
