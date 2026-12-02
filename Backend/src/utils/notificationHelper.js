import { query } from '../database/connection.js';

/**
 * Create notification helper
 * @param {number|array} userId - Single user ID or array of user IDs
 * @param {string} judul - Notification title
 * @param {string} pesan - Notification message
 * @param {string} tipe - Notification type: 'info', 'sukses', 'peringatan'
 */
export async function createNotification(userId, judul, pesan, tipe = 'info') {
  try {
    // Handle array of user IDs
    if (Array.isArray(userId)) {
      // Insert multiple notifications
      for (const id of userId) {
        await query(
          'INSERT INTO notifications (id_user, judul, pesan, tipe) VALUES (?, ?, ?, ?)',
          [id, judul, pesan, tipe]
        );
      }
      console.log(`✅ ${userId.length} notifikasi berhasil dibuat`);
      return { success: true, count: userId.length };
    }

    // Handle single user ID
    await query(
      'INSERT INTO notifications (id_user, judul, pesan, tipe) VALUES (?, ?, ?, ?)',
      [userId, judul, pesan, tipe]
    );
    console.log(`✅ Notifikasi berhasil dibuat untuk user ${userId}`);
    return { success: true, count: 1 };
  } catch (error) {
    console.error('❌ Error creating notification:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify all students in a class
 */
export async function notifyClassStudents(classId, judul, pesan, tipe = 'info') {
  try {
    // Get all students in this class
    const students = await query(
      `SELECT DISTINCT u.id_user 
       FROM users u
       JOIN class_members cm ON u.id_user = cm.id_user
       WHERE cm.id_kelas = ? AND u.role = 'student'`,
      [classId]
    );

    if (students.length === 0) {
      console.log(`⚠️  Tidak ada siswa di kelas ${classId}`);
      return { success: true, count: 0 };
    }

    const userIds = students.map(s => s.id_user);
    return await createNotification(userIds, judul, pesan, tipe);
  } catch (error) {
    console.error('❌ Error notifying class students:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify teacher of a class
 */
export async function notifyClassTeacher(classId, judul, pesan, tipe = 'info') {
  try {
    // Get teacher of this class
    const teachers = await query(
      'SELECT id_pengajar FROM classes WHERE id_kelas = ?',
      [classId]
    );

    if (!teachers || teachers.length === 0 || !teachers[0].id_pengajar) {
      console.log(`⚠️  Guru tidak ditemukan untuk kelas ${classId}`);
      return { success: false, error: 'Guru tidak ditemukan' };
    }

    return await createNotification(teachers[0].id_pengajar, judul, pesan, tipe);
  } catch (error) {
    console.error('❌ Error notifying class teacher:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify all admins
 */
export async function notifyAllAdmins(judul, pesan, tipe = 'info') {
  try {
    const admins = await query(
      "SELECT id_user FROM users WHERE role = 'admin'"
    );

    if (admins.length === 0) {
      console.log('⚠️  Tidak ada admin yang ditemukan');
      return { success: true, count: 0 };
    }

    const userIds = admins.map(a => a.id_user);
    return await createNotification(userIds, judul, pesan, tipe);
  } catch (error) {
    console.error('❌ Error notifying admins:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify quiz participants when quiz is published
 */
export async function notifyQuizPublished(quizId) {
  try {
    // Get quiz details
    const quizzes = await query(
      `SELECT q.judul, q.id_kelas, c.nama_kelas
       FROM quizzes q
       JOIN classes c ON q.id_kelas = c.id_kelas
       WHERE q.id_kuis = ?`,
      [quizId]
    );

    if (!quizzes || quizzes.length === 0) {
      return { success: false, error: 'Kuis tidak ditemukan' };
    }

    const quiz = quizzes[0];
    const judul = '📝 Kuis Baru Tersedia';
    const pesan = `Kuis "${quiz.judul}" telah dipublikasikan di kelas ${quiz.nama_kelas}. Segera kerjakan!`;

    return await notifyClassStudents(quiz.id_kelas, judul, pesan, 'info');
  } catch (error) {
    console.error('❌ Error notifying quiz published:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify teacher when student completes quiz
 */
export async function notifyQuizCompleted(attemptId) {
  try {
    // Get attempt details
    const attempts = await query(
      `SELECT qa.id_kuis, qa.id_user, q.judul as judul_kuis, q.id_kelas, 
              u.nama as nama_siswa, qa.skor
       FROM quiz_attempts qa
       JOIN quizzes q ON qa.id_kuis = q.id_kuis
       JOIN users u ON qa.id_user = u.id_user
       WHERE qa.id_attempt = ?`,
      [attemptId]
    );

    if (!attempts || attempts.length === 0) {
      return { success: false, error: 'Attempt tidak ditemukan' };
    }

    const attempt = attempts[0];
    const judul = '✅ Siswa Menyelesaikan Kuis';
    const pesan = `${attempt.nama_siswa} telah menyelesaikan kuis "${attempt.judul_kuis}" dengan skor ${attempt.skor || 'belum dinilai'}.`;

    return await notifyClassTeacher(attempt.id_kelas, judul, pesan, 'sukses');
  } catch (error) {
    console.error('❌ Error notifying quiz completed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify student when their quiz is graded
 */
export async function notifyQuizGraded(attemptId) {
  try {
    // Get attempt details
    const attempts = await query(
      `SELECT qa.id_user, q.judul as judul_kuis, qa.skor, qa.nilai_huruf
       FROM quiz_attempts qa
       JOIN quizzes q ON qa.id_kuis = q.id_kuis
       WHERE qa.id_attempt = ?`,
      [attemptId]
    );

    if (!attempts || attempts.length === 0) {
      return { success: false, error: 'Attempt tidak ditemukan' };
    }

    const attempt = attempts[0];
    const judul = '📊 Kuis Anda Telah Dinilai';
    const pesan = `Kuis "${attempt.judul_kuis}" telah dinilai. Skor Anda: ${attempt.skor} (${attempt.nilai_huruf || '-'})`;

    return await createNotification(attempt.id_user, judul, pesan, 'sukses');
  } catch (error) {
    console.error('❌ Error notifying quiz graded:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify teacher when student joins class
 */
export async function notifyStudentJoinedClass(classId, studentId) {
  try {
    // Get student name
    const students = await query(
      'SELECT nama FROM users WHERE id_user = ?',
      [studentId]
    );

    // Get class name
    const classes = await query(
      'SELECT nama_kelas FROM classes WHERE id_kelas = ?',
      [classId]
    );

    if (!students || students.length === 0 || !classes || classes.length === 0) {
      return { success: false, error: 'Data tidak ditemukan' };
    }

    const student = students[0];
    const classInfo = classes[0];

    const judul = '👥 Siswa Baru Bergabung';
    const pesan = `${student.nama} telah bergabung ke kelas ${classInfo.nama_kelas}.`;

    return await notifyClassTeacher(classId, judul, pesan, 'info');
  } catch (error) {
    console.error('❌ Error notifying student joined:', error);
    return { success: false, error: error.message };
  }
}

export default {
  createNotification,
  notifyClassStudents,
  notifyClassTeacher,
  notifyAllAdmins,
  notifyQuizPublished,
  notifyQuizCompleted,
  notifyQuizGraded,
  notifyStudentJoinedClass
};
