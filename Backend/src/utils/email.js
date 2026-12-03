import nodemailer from 'nodemailer';

// Create email transporter
function createTransporter() {
  // For development, use ethereal.email (fake SMTP)
  // For production, use real SMTP (Gmail, SendGrid, etc.)
  
  if (process.env.NODE_ENV === 'production') {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  
  // Development mode - log to console only
  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: process.env.ETHEREAL_USER || 'test@example.com',
      pass: process.env.ETHEREAL_PASS || 'testpassword',
    },
  });
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail(email, resetToken, nama) {
  try {
    const transporter = createTransporter();
    
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;
    
    const mailOptions = {
      from: `"TEKA Quiz System" <${process.env.SMTP_FROM || 'noreply@teka.test'}>`,
      to: email,
      subject: 'Reset Password - TEKA Quiz System',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Reset Password</h1>
          </div>
          
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #ddd; border-top: none;">
            <p style="margin-top: 0;">Halo <strong>${nama}</strong>,</p>
            
            <p>Kami menerima permintaan untuk mereset password akun Anda di TEKA Quiz System.</p>
            
            <p>Klik tombol di bawah ini untuk membuat password baru:</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetUrl}" 
                 style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                        color: white; 
                        padding: 12px 30px; 
                        text-decoration: none; 
                        border-radius: 5px; 
                        display: inline-block;
                        font-weight: bold;">
                Reset Password
              </a>
            </div>
            
            <p style="font-size: 14px; color: #666;">Atau copy link berikut ke browser Anda:</p>
            <p style="background: #fff; padding: 10px; border: 1px solid #ddd; border-radius: 5px; word-break: break-all; font-size: 12px;">
              ${resetUrl}
            </p>
            
            <p style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 14px; color: #666;">
              <strong>Catatan:</strong> Link ini hanya berlaku selama <strong>1 jam</strong>. 
              Jika Anda tidak meminta reset password, abaikan email ini.
            </p>
            
            <p style="font-size: 14px; color: #666; margin-bottom: 0;">
              Salam,<br>
              <strong>Tim TEKA</strong>
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 20px; color: #999; font-size: 12px;">
            <p>© ${new Date().getFullYear()} TEKA Quiz System. All rights reserved.</p>
          </div>
        </body>
        </html>
      `,
      text: `
Halo ${nama},

Kami menerima permintaan untuk mereset password akun Anda di TEKA Quiz System.

Klik link berikut untuk membuat password baru:
${resetUrl}

Link ini hanya berlaku selama 1 jam.
Jika Anda tidak meminta reset password, abaikan email ini.

Salam,
Tim TEKA
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    
    // Log for development
    if (process.env.NODE_ENV !== 'production') {
      console.log('Password reset email sent:', info.messageId);
      console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
      console.log('Reset URL:', resetUrl);
    }
    
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending password reset email:', error);
    throw new Error('Gagal mengirim email reset password');
  }
}

/**
 * Send welcome email (optional - for future)
 */
export async function sendWelcomeEmail(email, nama) {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"TEKA Quiz System" <${process.env.SMTP_FROM || 'noreply@teka.test'}>`,
      to: email,
      subject: 'Selamat Datang di TEKA Quiz System!',
      html: `
        <!DOCTYPE html>
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">Selamat Datang! 🎉</h1>
          </div>
          
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #ddd; border-top: none;">
            <p>Halo <strong>${nama}</strong>,</p>
            
            <p>Terima kasih telah bergabung dengan <strong>TEKA Quiz System</strong>!</p>
            
            <p>Akun Anda telah berhasil dibuat. Sekarang Anda dapat:</p>
            <ul>
              <li>Bergabung dengan kelas menggunakan kode kelas</li>
              <li>Mengikuti kuis dari pengajar</li>
              <li>Melihat riwayat dan perkembangan nilai Anda</li>
              <li>Bersaing di leaderboard kelas</li>
            </ul>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/login" 
                 style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                        color: white; 
                        padding: 12px 30px; 
                        text-decoration: none; 
                        border-radius: 5px; 
                        display: inline-block;
                        font-weight: bold;">
                Mulai Belajar
              </a>
            </div>
            
            <p style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
              Salam,<br>
              <strong>Tim TEKA</strong>
            </p>
          </div>
        </body>
        </html>
      `,
    };

    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('Error sending welcome email:', error);
    // Don't throw - welcome email is not critical
    return { success: false };
  }
}
