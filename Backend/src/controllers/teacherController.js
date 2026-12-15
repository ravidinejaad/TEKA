import multer from 'multer';
import { col, getNextSequence, transaction } from '../database/connection.js';
import { deleteClassCascade, deleteQuizCascade } from '../database/cascadeHelper.js';
import { generateRandomCode } from '../utils/stringUtils.js';
import { notifyQuizPublished, notifyAllAdmins } from '../utils/notificationHelper.js';
import { parseQuestionFile, generateQuestionTemplate } from '../utils/excelHelper.js';

// Multer config for Excel upload
const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.mimetype === 'application/vnd.ms-excel'
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files allowed'));
    }
  },
});

// Get teacher statistics
export async function getTeacherStats(req, res) {
  try {
    const teacherId = Number(req.user.id_user);

    const classes = await col('classes').find({ id_pengajar: teacherId }).toArray();
    const classIds = classes.map((c) => c.id_kelas);
    const classMap = new Map(classes.map((c) => [c.id_kelas, c]));

    const [members, quizzes] = await Promise.all([
      classIds.length
        ? col('class_members').find({ id_kelas: { $in: classIds } }).sort({ tanggal_gabung: -1 }).toArray()
        : [],
      classIds.length
        ? col('quizzes').find({ id_kelas: { $in: classIds } }).toArray()
        : [],
    ]);

    const totalStudents = new Set(members.map((m) => m.id_user)).size;
    const totalClasses = classes.length;
    const totalQuizzes = quizzes.length;
    const publishedQuizzes = quizzes.filter((q) => q.status === 'published').length;

    const quizIds = quizzes.map((q) => q.id_kuis);
    const quizMap = new Map(quizzes.map((q) => [q.id_kuis, q]));

    const finishedAttempts = quizIds.length
      ? await col('quiz_attempts')
          .find({ id_kuis: { $in: quizIds }, status: { $in: ['submitted', 'graded'] } })
          .toArray()
      : [];

    const totalAttempts = finishedAttempts.length;
    const validScores = finishedAttempts
      .map((a) => a.skor)
      .filter((s) => s !== null && s !== undefined)
      .map(Number);
    const averageScore =
      validScores.length > 0
        ? validScores.reduce((acc, s) => acc + s, 0) / validScores.length
        : 0;

    // Collect involved student IDs for activity feed and averages
    const allStudentIds = [
      ...new Set([
        ...finishedAttempts.map((a) => a.id_user),
        ...members.slice(0, 10).map((m) => m.id_user),
      ]),
    ];
    const students = allStudentIds.length
      ? await col('users')
          .find({ id_user: { $in: allStudentIds } }, { projection: { id_user: 1, nama: 1 } })
          .toArray()
      : [];
    const studentMap = new Map(students.map((s) => [s.id_user, s]));

    const sortedAttempts = [...finishedAttempts].sort((a, b) => {
      const tA = new Date(a.waktu_kirim || a.waktu_mulai).getTime();
      const tB = new Date(b.waktu_kirim || b.waktu_mulai).getTime();
      return tB - tA;
    });

    const recentActivities = [
      ...sortedAttempts.slice(0, 10).map((att) => {
        const q = quizMap.get(att.id_kuis) || {};
        const c = classMap.get(q.id_kelas) || {};
        const u = studentMap.get(att.id_user) || {};
        const scoreVal = att.skor !== null && att.skor !== undefined ? Number(att.skor) : null;
        return {
          id: `quiz-${att.id_percobaan}`,
          type: 'quiz',
          quizId: att.id_kuis,
          classId: c.id_kelas,
          attemptId: att.id_percobaan,
          title: q.judul || null,
          className: c.nama_kelas || null,
          studentName: u.nama || null,
          timestamp: att.waktu_kirim || att.waktu_mulai,
          score: scoreVal,
          attemptStatus: att.status,
          status: scoreVal !== null && scoreVal >= 70 ? 'passed' : 'completed',
        };
      }),
      ...members.slice(0, 10).map((m) => {
        const c = classMap.get(m.id_kelas) || {};
        const u = studentMap.get(m.id_user) || {};
        return {
          id: `join-${m.id_anggota}`,
          type: 'join',
          classId: c.id_kelas,
          title: `Bergabung ke kelas ${c.nama_kelas || ''}`,
          className: c.nama_kelas || null,
          studentName: u.nama || null,
          timestamp: m.tanggal_gabung,
          score: null,
          status: 'joined',
        };
      }),
    ]
      .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0))
      .slice(0, 10);

    // Average score per student across teacher's classes
    const byStudent = new Map();
    for (const att of finishedAttempts) {
      if (att.skor === null || att.skor === undefined) continue;
      if (!byStudent.has(att.id_user)) byStudent.set(att.id_user, []);
      byStudent.get(att.id_user).push(Number(att.skor));
    }

    const studentAverages = [...byStudent.entries()]
      .map(([uid, scores]) => {
        const u = studentMap.get(uid) || {};
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        return {
          id: uid,
          name: u.nama || 'Siswa',
          totalAttempts: scores.length,
          average: Number(avg.toFixed(1)),
        };
      })
      .sort((a, b) => b.average - a.average)
      .slice(0, 8);

    res.json({
      success: true,
      data: {
        totalStudents,
        totalQuizzes,
        publishedQuizzes,
        totalClasses,
        totalAttempts,
        averageScore,
        recentActivities,
        studentAverages,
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
    const teacherId = Number(req.user.id_user);

    const rawClasses = await col('classes')
      .find(
        { id_pengajar: teacherId },
        {
          projection: {
            _id: 0,
            id_kelas: 1,
            nama_kelas: 1,
            kode_kelas: 1,
            deskripsi: 1,
            created_at: 1,
          },
        }
      )
      .sort({ created_at: -1 })
      .toArray();

    const classIds = rawClasses.map((c) => c.id_kelas);

    const [memberCounts, allQuizzes] = await Promise.all([
      classIds.length
        ? col('class_members')
            .aggregate([
              { $match: { id_kelas: { $in: classIds } } },
              { $group: { _id: '$id_kelas', count: { $sum: 1 } } },
            ])
            .toArray()
        : [],
      classIds.length
        ? col('quizzes')
            .find({ id_kelas: { $in: classIds } })
            .sort({ created_at: -1 })
            .toArray()
        : [],
    ]);

    const memberCountMap = new Map(memberCounts.map((m) => [m._id, m.count]));
    const quizIds = allQuizzes.map((q) => q.id_kuis);

    const qqDocs = quizIds.length
      ? await col('quiz_questions').find({ id_kuis: { $in: quizIds } }).toArray()
      : [];
    const qqSetMap = new Map();
    for (const qq of qqDocs) {
      if (!qqSetMap.has(qq.id_kuis)) qqSetMap.set(qq.id_kuis, new Set());
      qqSetMap.get(qq.id_kuis).add(qq.id_soal);
    }

    const quizzesByClass = new Map();
    for (const q of allQuizzes) {
      if (!quizzesByClass.has(q.id_kelas)) quizzesByClass.set(q.id_kelas, []);
      quizzesByClass.get(q.id_kelas).push({
        id_kuis: q.id_kuis,
        judul: q.judul,
        deskripsi: q.deskripsi,
        durasi_menit: q.durasi_menit,
        waktu_mulai: q.waktu_mulai,
        waktu_selesai: q.waktu_selesai,
        status: q.status,
        bisa_coba_ulang: q.bisa_coba_ulang,
        tampilkan_jawaban: q.tampilkan_jawaban,
        tampilkan_pembahasan: q.tampilkan_pembahasan,
        created_at: q.created_at,
        jumlah_soal: qqSetMap.get(q.id_kuis)?.size || 0,
      });
    }

    const classes = rawClasses.map((cls) => ({
      ...cls,
      jumlah_anggota: memberCountMap.get(cls.id_kelas) || 0,
      quizzes: quizzesByClass.get(cls.id_kelas) || [],
    }));

    res.json({
      success: true,
      data: { classes },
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
    const teacherId = Number(req.user.id_user);

    const classes = await col('classes').find({ id_pengajar: teacherId }).toArray();
    const classIds = classes.map((c) => c.id_kelas);
    const classNameMap = new Map(classes.map((c) => [c.id_kelas, c.nama_kelas]));

    if (classIds.length === 0) {
      return res.json({ success: true, data: { quizzes: [] } });
    }

    const rawQuizzes = await col('quizzes')
      .find({ id_kelas: { $in: classIds } })
      .sort({ created_at: -1 })
      .toArray();

    const quizIds = rawQuizzes.map((q) => q.id_kuis);

    const [qqDocs, attemptDocs] = await Promise.all([
      quizIds.length ? col('quiz_questions').find({ id_kuis: { $in: quizIds } }).toArray() : [],
      quizIds.length
        ? col('quiz_attempts')
            .find({ id_kuis: { $in: quizIds }, status: { $in: ['submitted', 'graded'] } })
            .toArray()
        : [],
    ]);

    const soalSetMap = new Map();
    for (const qq of qqDocs) {
      if (!soalSetMap.has(qq.id_kuis)) soalSetMap.set(qq.id_kuis, new Set());
      soalSetMap.get(qq.id_kuis).add(qq.id_soal);
    }

    const attemptStatsMap = new Map();
    for (const att of attemptDocs) {
      if (!attemptStatsMap.has(att.id_kuis)) {
        attemptStatsMap.set(att.id_kuis, { count: 0, scores: [] });
      }
      const st = attemptStatsMap.get(att.id_kuis);
      st.count++;
      if (att.skor !== null && att.skor !== undefined) {
        st.scores.push(Number(att.skor));
      }
    }

    const quizzes = rawQuizzes.map((q) => {
      const soalCount = soalSetMap.get(q.id_kuis)?.size || 0;
      const attSt = attemptStatsMap.get(q.id_kuis) || { count: 0, scores: [] };
      const avgScore =
        attSt.scores.length > 0
          ? Number((attSt.scores.reduce((a, b) => a + b, 0) / attSt.scores.length).toFixed(1))
          : 0;

      return {
        id_kuis: q.id_kuis,
        id_kelas: q.id_kelas,
        judul: q.judul,
        deskripsi: q.deskripsi,
        status: q.status,
        durasi_menit: q.durasi_menit,
        waktu_mulai: q.waktu_mulai,
        waktu_selesai: q.waktu_selesai,
        bisa_coba_ulang: q.bisa_coba_ulang,
        tampilkan_jawaban: q.tampilkan_jawaban,
        tampilkan_pembahasan: q.tampilkan_pembahasan,
        memerlukan_kode: q.memerlukan_kode,
        kode_akses: q.kode_akses,
        acak_soal: q.acak_soal,
        acak_opsi: q.acak_opsi,
        batas_keluar: q.batas_keluar,
        created_at: q.created_at,
        nama_kelas: classNameMap.get(q.id_kelas) || null,
        jumlah_soal: soalCount,
        questionCount: soalCount,
        attemptCount: attSt.count,
        total_attempts: attSt.count,
        average_score: avgScore,
      };
    });

    res.json({
      success: true,
      data: { quizzes },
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
    const teacherId = Number(req.user.id_user);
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
      const existing = await col('classes').findOne(
        { kode_kelas },
        { projection: { id_kelas: 1 } }
      );
      if (!existing) isUnique = true;
    }

    const id_kelas = await getNextSequence('classes');
    const now = new Date();

    await col('classes').insertOne({
      id_kelas,
      id_pengajar: teacherId,
      nama_kelas: nama_kelas.trim(),
      kode_kelas,
      deskripsi: deskripsi || null,
      id_kategori: null,
      created_at: now,
      updated_at: now,
    });

    res.status(201).json({
      success: true,
      message: 'Kelas berhasil dibuat',
      data: {
        id_kelas,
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
    const teacherId = Number(req.user.id_user);
    const classId = Number(req.params.id);

    const classData = await col('classes').findOne(
      { id_kelas: classId, id_pengajar: teacherId },
      { projection: { id_kelas: 1 } }
    );

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan atau Anda tidak memiliki akses',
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
    const teacherId = Number(req.user.id_user);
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
      questions,
    } = req.body;

    const classId = Number(id_kelas);
    const classData = await col('classes').findOne(
      { id_kelas: classId },
      { projection: { id_pengajar: 1 } }
    );

    if (!classData || classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kelas ini',
      });
    }

    const finalKodeAkses = memerlukan_kode
      ? kode_akses && String(kode_akses).trim()
        ? String(kode_akses).trim().toUpperCase()
        : generateRandomCode(6)
      : null;

    const parsedBatasKeluar =
      batas_keluar === null
        ? null
        : batas_keluar !== undefined && batas_keluar !== '' && !Number.isNaN(parseInt(batas_keluar, 10))
        ? Math.max(0, parseInt(batas_keluar, 10))
        : 3;

    const quizId = await transaction(async (session) => {
      const id_kuis = await getNextSequence('quizzes', session);
      const now = new Date();

      await col('quizzes').insertOne(
        {
          id_kuis,
          id_kelas: classId,
          judul,
          deskripsi: deskripsi || null,
          durasi_menit: Number(durasi_menit) || 30,
          waktu_mulai: waktu_mulai ? new Date(waktu_mulai) : now,
          waktu_selesai: waktu_selesai ? new Date(waktu_selesai) : now,
          status: 'published',
          kode_akses: finalKodeAkses,
          memerlukan_kode: Boolean(memerlukan_kode),
          bisa_coba_ulang: Boolean(bisa_coba_ulang),
          tampilkan_jawaban: Boolean(tampilkan_jawaban),
          tampilkan_pembahasan: Boolean(tampilkan_pembahasan),
          acak_soal: Boolean(acak_soal),
          acak_opsi: Boolean(acak_opsi),
          batas_keluar: parsedBatasKeluar,
          created_at: now,
          updated_at: now,
        },
        { session }
      );

      if (questions && questions.length > 0) {
        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];

          let jenisSoal = q.jenis_soal || 'pilihan_ganda';
          if (jenisSoal === 'esai' || jenisSoal === 'isian_singkat') jenisSoal = 'essai';

          let kunciJawaban = q.kunci_jawaban || '';
          if (!kunciJawaban) kunciJawaban = '-';

          const questionId = await getNextSequence('questions', session);
          await col('questions').insertOne(
            {
              id_soal: questionId,
              id_pengajar: teacherId,
              pertanyaan: q.pertanyaan,
              jenis_soal: jenisSoal,
              multiple_choice: jenisSoal === 'pilihan_ganda_multiple',
              bisa_multiple_answer: jenisSoal === 'pilihan_ganda_multiple',
              kunci_jawaban: kunciJawaban,
              pembahasan: q.pembahasan || null,
              created_at: now,
              updated_at: now,
            },
            { session }
          );

          if ((jenisSoal === 'pilihan_ganda' || jenisSoal === 'pilihan_ganda_multiple') && q.options) {
            const optionDocs = [];
            for (let j = 0; j < q.options.length; j++) {
              const opt = q.options[j];
              const id_opsi = await getNextSequence('question_options', session);
              optionDocs.push({
                id_opsi,
                id_soal: questionId,
                label_opsi: opt.label,
                teks_opsi: opt.teks,
                urutan: j + 1,
              });
            }
            if (optionDocs.length > 0) {
              await col('question_options').insertMany(optionDocs, { session });
            }
          }

          const id_kuis_soal = await getNextSequence('quiz_questions', session);
          await col('quiz_questions').insertOne(
            {
              id_kuis_soal,
              id_kuis,
              id_soal: questionId,
              bobot: q.bobot !== undefined ? Number(q.bobot) : 1.0,
              urutan: q.urutan || i + 1,
            },
            { session }
          );
        }
      }

      return id_kuis;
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
      data: { id_kuis: quizId },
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
    const teacherId = Number(req.user.id_user);
    const quizId = Number(req.params.id);

    const quiz = await col('quizzes').findOne({ id_kuis: quizId });
    const cls = quiz
      ? await col('classes').findOne({ id_kelas: quiz.id_kelas, id_pengajar: teacherId })
      : null;

    if (!quiz || !cls) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan atau Anda tidak memiliki akses',
      });
    }

    await transaction(async (session) => {
      await deleteQuizCascade(quizId, session);
    });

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
        message: 'File Excel tidak ditemukan',
      });
    }

    const questions = await parseQuestionFile(req.file.buffer);

    res.json({
      success: true,
      message: `Berhasil membaca ${questions.length} soal dari Excel`,
      data: { questions },
    });
  } catch (error) {
    console.error('Import error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Gagal mengimport soal',
      error: error.message,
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
