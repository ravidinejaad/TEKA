import { col, getNextSequence } from '../database/connection.js';

/**
 * Map internal notification tipe into schema-compatible enum while preserving compatibility
 */
function normalizeNotificationType(tipe) {
  if (tipe === 'quiz_baru' || tipe === 'pengumuman' || tipe === 'aktivitas') {
    return tipe;
  }
  return tipe || 'pengumuman';
}

/**
 * Create notification helper
 * @param {number|array} userId - Single user ID or array of user IDs
 * @param {string} judul - Notification title
 * @param {string} pesan - Notification message
 * @param {string} tipe - Notification type
 */
export async function createNotification(userId, judul, pesan, tipe = 'info') {
  try {
    const now = new Date();
    const normalizedType = normalizeNotificationType(tipe);

    if (Array.isArray(userId)) {
      const uniqueIds = [...new Set(userId.map((id) => Number(id)).filter((id) => !Number.isNaN(id)))];
      if (uniqueIds.length === 0) return { success: true, count: 0 };

      const docs = [];
      for (const id of uniqueIds) {
        const id_notifikasi = await getNextSequence('notifications');
        docs.push({
          id_notifikasi,
          id_user: id,
          judul,
          pesan: pesan ?? null,
          tipe: normalizedType,
          terbaca: false,
          created_at: now,
        });
      }
      await col('notifications').insertMany(docs);
      return { success: true, count: docs.length };
    }

    const id_notifikasi = await getNextSequence('notifications');
    await col('notifications').insertOne({
      id_notifikasi,
      id_user: Number(userId),
      judul,
      pesan: pesan ?? null,
      tipe: normalizedType,
      terbaca: false,
      created_at: now,
    });
    return { success: true, count: 1 };
  } catch (error) {
    console.error('Error creating notification:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify all students in a class
 */
export async function notifyClassStudents(classId, judul, pesan, tipe = 'info') {
  try {
    const cid = Number(classId);
    const members = await col('class_members').find({ id_kelas: cid }).toArray();
    if (members.length === 0) return { success: true, count: 0 };

    const memberIds = [...new Set(members.map((m) => m.id_user))];
    const students = await col('users')
      .find({ id_user: { $in: memberIds }, role: 'student' }, { projection: { id_user: 1 } })
      .toArray();

    if (students.length === 0) {
      return { success: true, count: 0 };
    }

    const userIds = students.map((s) => s.id_user);
    return await createNotification(userIds, judul, pesan, tipe);
  } catch (error) {
    console.error('Error notifying class students:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify teacher of a class
 */
export async function notifyClassTeacher(classId, judul, pesan, tipe = 'info') {
  try {
    const cls = await col('classes').findOne(
      { id_kelas: Number(classId) },
      { projection: { id_pengajar: 1 } }
    );

    if (!cls || !cls.id_pengajar) {
      return { success: false, error: 'Guru tidak ditemukan' };
    }

    return await createNotification(cls.id_pengajar, judul, pesan, tipe);
  } catch (error) {
    console.error('Error notifying class teacher:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify all admins
 */
export async function notifyAllAdmins(judul, pesan, tipe = 'info') {
  try {
    const admins = await col('users')
      .find({ role: 'admin' }, { projection: { id_user: 1 } })
      .toArray();
    if (admins.length === 0) {
      return { success: true, count: 0 };
    }

    const userIds = admins.map((a) => a.id_user);
    return await createNotification(userIds, judul, pesan, tipe);
  } catch (error) {
    console.error('Error notifying admins:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify quiz participants when quiz is published
 */
export async function notifyQuizPublished(quizId) {
  try {
    const quiz = await col('quizzes').findOne({ id_kuis: Number(quizId) });
    if (!quiz) {
      return { success: false, error: 'Kuis tidak ditemukan' };
    }

    const cls = await col('classes').findOne({ id_kelas: quiz.id_kelas });
    if (!cls) {
      return { success: false, error: 'Kelas tidak ditemukan' };
    }

    const judul = 'Kuis Baru Tersedia';
    const pesan = `Kuis "${quiz.judul}" telah dipublikasikan di kelas ${cls.nama_kelas}. Segera kerjakan!`;

    return await notifyClassStudents(quiz.id_kelas, judul, pesan, 'info');
  } catch (error) {
    console.error('Error notifying quiz published:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify teacher when student completes quiz
 */
export async function notifyQuizCompleted(attemptId) {
  try {
    const attempt = await col('quiz_attempts').findOne({ id_percobaan: Number(attemptId) });
    if (!attempt) {
      return { success: false, error: 'Percobaan tidak ditemukan' };
    }

    const [quiz, student] = await Promise.all([
      col('quizzes').findOne({ id_kuis: attempt.id_kuis }),
      col('users').findOne({ id_user: attempt.id_user }, { projection: { nama: 1 } }),
    ]);

    if (!quiz || !student) {
      return { success: false, error: 'Data kuis atau siswa tidak ditemukan' };
    }

    const judul = 'Siswa Menyelesaikan Kuis';
    const scoreInfo =
      attempt.skor !== null && attempt.skor !== undefined
        ? `dengan skor ${Math.round(Number(attempt.skor))}`
        : '(menunggu penilaian esai)';
    const pesan = `${student.nama} telah menyelesaikan kuis "${quiz.judul}" ${scoreInfo}.`;

    return await notifyClassTeacher(quiz.id_kelas, judul, pesan, 'sukses');
  } catch (error) {
    console.error('Error notifying quiz completed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify student when their quiz is graded
 */
export async function notifyQuizGraded(attemptId) {
  try {
    const attempt = await col('quiz_attempts').findOne({ id_percobaan: Number(attemptId) });
    if (!attempt) {
      return { success: false, error: 'Percobaan tidak ditemukan' };
    }

    const quiz = await col('quizzes').findOne({ id_kuis: attempt.id_kuis }, { projection: { judul: 1 } });
    if (!quiz) {
      return { success: false, error: 'Kuis tidak ditemukan' };
    }

    const judul = 'Kuis Anda Telah Dinilai';
    const pesan = `Kuis "${quiz.judul}" telah dinilai. Skor Anda: ${
      attempt.skor !== null && attempt.skor !== undefined ? Math.round(Number(attempt.skor)) : '-'
    }.`;

    return await createNotification(attempt.id_user, judul, pesan, 'sukses');
  } catch (error) {
    console.error('Error notifying quiz graded:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify teacher when student joins class
 */
export async function notifyStudentJoinedClass(classId, studentId) {
  try {
    const [student, cls] = await Promise.all([
      col('users').findOne({ id_user: Number(studentId) }, { projection: { nama: 1 } }),
      col('classes').findOne({ id_kelas: Number(classId) }, { projection: { nama_kelas: 1 } }),
    ]);

    if (!student || !cls) {
      return { success: false, error: 'Data tidak ditemukan' };
    }

    const judul = 'Siswa Baru Bergabung';
    const pesan = `${student.nama} telah bergabung ke kelas ${cls.nama_kelas}.`;

    return await notifyClassTeacher(classId, judul, pesan, 'info');
  } catch (error) {
    console.error('Error notifying student joined:', error);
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
  notifyStudentJoinedClass,
};
