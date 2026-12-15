import { col, getNextSequence, transaction, escapeRegex } from '../database/connection.js';
import { deleteQuizCascade } from '../database/cascadeHelper.js';
import { notifyQuizPublished } from '../utils/notificationHelper.js';

function parseBatasKeluar(val, defaultVal = 3) {
  if (val === undefined) return defaultVal;
  if (val === null || val === '') return null;
  const parsed = parseInt(val, 10);
  if (Number.isNaN(parsed) || parsed < 0) return defaultVal;
  return parsed;
}

// Create quiz (teacher only)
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
        data: null,
      });
    }

    const start = new Date(waktu_mulai);
    const end = new Date(waktu_selesai);

    if (start >= end) {
      return res.status(400).json({
        success: false,
        message: 'Waktu selesai harus lebih besar dari waktu mulai',
        data: null,
      });
    }

    const quizId = await transaction(async (session) => {
      const id_kuis = await getNextSequence('quizzes', session);
      const now = new Date();

      await col('quizzes').insertOne(
        {
          id_kuis,
          id_kelas: classId,
          judul,
          deskripsi: deskripsi || null,
          durasi_menit: Number(durasi_menit),
          waktu_mulai: start,
          waktu_selesai: end,
          status: 'draft',
          kode_akses: memerlukan_kode && kode_akses ? String(kode_akses).trim() : null,
          memerlukan_kode: Boolean(memerlukan_kode),
          bisa_coba_ulang: Boolean(bisa_coba_ulang),
          tampilkan_jawaban: Boolean(tampilkan_jawaban),
          tampilkan_pembahasan: Boolean(tampilkan_pembahasan),
          acak_soal: Boolean(acak_soal),
          acak_opsi: Boolean(acak_opsi),
          batas_keluar: parseBatasKeluar(batas_keluar, 3),
          created_at: now,
          updated_at: now,
        },
        { session }
      );

      if (questions && questions.length > 0) {
        const qqDocs = [];
        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];
          const id_kuis_soal = await getNextSequence('quiz_questions', session);
          qqDocs.push({
            id_kuis_soal,
            id_kuis,
            id_soal: Number(q.id_soal),
            bobot: q.bobot !== undefined ? Number(q.bobot) : 1.0,
            urutan: i + 1,
          });
        }
        await col('quiz_questions').insertMany(qqDocs, { session });
      }

      return id_kuis;
    });

    const quiz = await getQuizWithQuestions(quizId);

    res.status(201).json({
      success: true,
      message: 'Kuis berhasil dibuat',
      data: quiz,
    });
  } catch (error) {
    console.error('Create quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat membuat kuis',
      data: null,
    });
  }
}

// Get quiz with questions helper
async function getQuizWithQuestions(quizId) {
  const qzid = Number(quizId);
  const quiz = await col('quizzes').findOne(
    { id_kuis: qzid },
    {
      projection: {
        _id: 0,
        id_kuis: 1,
        id_kelas: 1,
        judul: 1,
        deskripsi: 1,
        durasi_menit: 1,
        waktu_mulai: 1,
        waktu_selesai: 1,
        status: 1,
        bisa_coba_ulang: 1,
        tampilkan_jawaban: 1,
        tampilkan_pembahasan: 1,
        memerlukan_kode: 1,
        kode_akses: 1,
        acak_soal: 1,
        acak_opsi: 1,
        batas_keluar: 1,
        created_at: 1,
      },
    }
  );

  if (!quiz) return null;

  const qqList = await col('quiz_questions')
    .find({ id_kuis: qzid })
    .sort({ urutan: 1 })
    .toArray();

  if (qqList.length === 0) {
    return { ...quiz, questions: [] };
  }

  const questionIds = qqList.map((qq) => qq.id_soal);
  const [questionDocs, optionDocs] = await Promise.all([
    col('questions').find({ id_soal: { $in: questionIds } }).toArray(),
    col('question_options')
      .find({ id_soal: { $in: questionIds } }, { projection: { _id: 0, id_soal: 1, id_opsi: 1, label_opsi: 1, teks_opsi: 1, urutan: 1 } })
      .sort({ urutan: 1 })
      .toArray(),
  ]);

  const qMap = new Map(questionDocs.map((q) => [q.id_soal, q]));
  const optMap = new Map();
  for (const opt of optionDocs) {
    if (!optMap.has(opt.id_soal)) optMap.set(opt.id_soal, []);
    optMap.get(opt.id_soal).push({
      id_opsi: opt.id_opsi,
      label_opsi: opt.label_opsi,
      teks_opsi: opt.teks_opsi,
      urutan: opt.urutan,
    });
  }

  const questionsWithOptions = qqList
    .map((qq) => {
      const q = qMap.get(qq.id_soal);
      if (!q) return null;
      const isChoice = q.jenis_soal === 'pilihan_ganda' || q.jenis_soal === 'pilihan_ganda_multiple';
      return {
        id_kuis_soal: qq.id_kuis_soal,
        id_soal: qq.id_soal,
        bobot: qq.bobot,
        urutan: qq.urutan,
        pertanyaan: q.pertanyaan,
        jenis_soal: q.jenis_soal,
        options: isChoice ? optMap.get(qq.id_soal) || [] : [],
      };
    })
    .filter(Boolean);

  return {
    ...quiz,
    questions: questionsWithOptions,
  };
}

// Get class quizzes
export async function getClassQuizzes(req, res) {
  try {
    const classId = Number(req.params.classId);
    const userId = Number(req.user.id_user);
    const { page = 1, limit = 10, status } = req.query;

    const classData = await col('classes').findOne(
      { id_kelas: classId },
      { projection: { id_pengajar: 1 } }
    );

    if (!classData) {
      return res.status(404).json({
        success: false,
        message: 'Kelas tidak ditemukan',
        data: null,
      });
    }

    const filter = { id_kelas: classId };

    if (req.user.role === 'student') {
      const isMember = await col('class_members').findOne(
        { id_kelas: classId, id_user: userId },
        { projection: { id_anggota: 1 } }
      );
      if (!isMember) {
        return res.status(403).json({
          success: false,
          message: 'Anda bukan anggota kelas ini',
          data: null,
        });
      }
      filter.status = 'published';
    } else if (req.user.role === 'teacher') {
      if (classData.id_pengajar !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Anda tidak memiliki akses ke kelas ini',
          data: null,
        });
      }
      if (status) filter.status = status;
    } else if (status) {
      filter.status = status;
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 10);
    const offset = (pageNum - 1) * limitNum;

    const [total, rawQuizzes] = await Promise.all([
      col('quizzes').countDocuments(filter),
      col('quizzes')
        .find(filter, {
          projection: {
            _id: 0,
            id_kuis: 1,
            judul: 1,
            deskripsi: 1,
            durasi_menit: 1,
            waktu_mulai: 1,
            waktu_selesai: 1,
            status: 1,
            bisa_coba_ulang: 1,
            created_at: 1,
          },
        })
        .sort({ waktu_mulai: -1 })
        .skip(offset)
        .limit(limitNum)
        .toArray(),
    ]);

    const quizIds = rawQuizzes.map((q) => q.id_kuis);
    const qqCounts =
      quizIds.length === 0
        ? []
        : await col('quiz_questions')
            .aggregate([
              { $match: { id_kuis: { $in: quizIds } } },
              { $group: { _id: '$id_kuis', count: { $sum: 1 } } },
            ])
            .toArray();
    const countMap = new Map(qqCounts.map((c) => [c._id, c.count]));

    const quizzes = rawQuizzes.map((q) => ({
      ...q,
      total_soal: countMap.get(q.id_kuis) || 0,
    }));

    res.json({
      success: true,
      message: 'Daftar kuis berhasil diambil',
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
    console.error('Get class quizzes error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil daftar kuis',
      data: null,
    });
  }
}

// Get quiz detail
export async function getQuizDetail(req, res) {
  try {
    const quizId = Number(req.params.id);
    const userId = Number(req.user.id_user);

    const quiz = await col('quizzes').findOne(
      { id_kuis: quizId },
      {
        projection: {
          _id: 0,
          id_kuis: 1,
          id_kelas: 1,
          judul: 1,
          deskripsi: 1,
          durasi_menit: 1,
          waktu_mulai: 1,
          waktu_selesai: 1,
          status: 1,
          bisa_coba_ulang: 1,
          tampilkan_jawaban: 1,
          tampilkan_pembahasan: 1,
          memerlukan_kode: 1,
          kode_akses: 1,
          acak_soal: 1,
          acak_opsi: 1,
          batas_keluar: 1,
        },
      }
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null,
      });
    }

    const classData = await col('classes').findOne(
      { id_kelas: quiz.id_kelas },
      { projection: { id_pengajar: 1 } }
    );

    if (req.user.role === 'teacher') {
      if (!classData || classData.id_pengajar !== userId) {
        return res.status(403).json({
          success: false,
          message: 'Anda tidak memiliki akses ke kuis ini',
          data: null,
        });
      }
    } else if (req.user.role === 'student') {
      if (quiz.status !== 'published') {
        return res.status(403).json({
          success: false,
          message: 'Kuis belum dipublikasikan',
          data: null,
        });
      }

      const isMember = await col('class_members').findOne(
        { id_kelas: quiz.id_kelas, id_user: userId },
        { projection: { id_anggota: 1 } }
      );

      if (!isMember) {
        return res.status(403).json({
          success: false,
          message: 'Anda bukan anggota kelas ini',
          data: null,
        });
      }
    }

    const qqList = await col('quiz_questions')
      .find({ id_kuis: quizId })
      .sort({ urutan: 1 })
      .toArray();

    const questionIds = qqList.map((qq) => qq.id_soal);
    const [questionDocs, optionDocs] =
      questionIds.length === 0
        ? [[], []]
        : await Promise.all([
            col('questions').find({ id_soal: { $in: questionIds } }).toArray(),
            req.user.role === 'teacher' || quiz.status === 'published'
              ? col('question_options')
                  .find(
                    { id_soal: { $in: questionIds } },
                    { projection: { _id: 0, id_soal: 1, id_opsi: 1, label_opsi: 1, teks_opsi: 1, urutan: 1 } }
                  )
                  .sort({ urutan: 1 })
                  .toArray()
              : Promise.resolve([]),
          ]);

    const qMap = new Map(questionDocs.map((q) => [q.id_soal, q]));
    const optMap = new Map();
    for (const opt of optionDocs) {
      if (!optMap.has(opt.id_soal)) optMap.set(opt.id_soal, []);
      optMap.get(opt.id_soal).push({
        id_opsi: opt.id_opsi,
        label_opsi: opt.label_opsi,
        teks_opsi: opt.teks_opsi,
      });
    }

    const questionsWithOptions = qqList
      .map((qq) => {
        const q = qMap.get(qq.id_soal);
        if (!q) return null;

        const item = {
          id_kuis_soal: qq.id_kuis_soal,
          id_soal: qq.id_soal,
          bobot: qq.bobot,
          urutan: qq.urutan,
          pertanyaan: q.pertanyaan,
          jenis_soal: q.jenis_soal,
        };

        if (req.user.role === 'teacher') {
          item.kunci_jawaban = q.kunci_jawaban;
          item.pembahasan = q.pembahasan;
        }

        if (
          (req.user.role === 'teacher' || quiz.status === 'published') &&
          (q.jenis_soal === 'pilihan_ganda' || q.jenis_soal === 'pilihan_ganda_multiple')
        ) {
          item.options = optMap.get(qq.id_soal) || [];
        }

        return item;
      })
      .filter(Boolean);

    if (req.user.role === 'student') {
      delete quiz.kode_akses;
    }

    res.json({
      success: true,
      message: 'Detail kuis berhasil diambil',
      data: {
        ...quiz,
        questions: questionsWithOptions,
      },
    });
  } catch (error) {
    console.error('Get quiz detail error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil detail kuis',
      data: null,
    });
  }
}

// Update quiz (teacher only)
export async function updateQuiz(req, res) {
  try {
    const quizId = Number(req.params.id);
    const teacherId = Number(req.user.id_user);
    const {
      judul,
      deskripsi,
      durasi_menit,
      waktu_mulai,
      waktu_selesai,
      status,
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

    const quiz = await col('quizzes').findOne(
      { id_kuis: quizId },
      { projection: { id_kelas: 1 } }
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null,
      });
    }

    const classData = await col('classes').findOne(
      { id_kelas: quiz.id_kelas },
      { projection: { id_pengajar: 1 } }
    );

    if (!classData || classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk mengubah kuis ini',
        data: null,
      });
    }

    await transaction(async (session) => {
      const updateFields = {};
      if (judul !== undefined && judul) updateFields.judul = judul;
      if (deskripsi !== undefined) updateFields.deskripsi = deskripsi || null;
      if (durasi_menit !== undefined && durasi_menit) updateFields.durasi_menit = Number(durasi_menit);
      if (waktu_mulai !== undefined && waktu_mulai) updateFields.waktu_mulai = new Date(waktu_mulai);
      if (waktu_selesai !== undefined && waktu_selesai) updateFields.waktu_selesai = new Date(waktu_selesai);
      if (bisa_coba_ulang !== undefined) updateFields.bisa_coba_ulang = Boolean(bisa_coba_ulang);
      if (tampilkan_jawaban !== undefined) updateFields.tampilkan_jawaban = Boolean(tampilkan_jawaban);
      if (tampilkan_pembahasan !== undefined) updateFields.tampilkan_pembahasan = Boolean(tampilkan_pembahasan);
      if (memerlukan_kode !== undefined) updateFields.memerlukan_kode = Boolean(memerlukan_kode);
      if (kode_akses !== undefined) updateFields.kode_akses = kode_akses || null;
      if (acak_soal !== undefined) updateFields.acak_soal = Boolean(acak_soal);
      if (acak_opsi !== undefined) updateFields.acak_opsi = Boolean(acak_opsi);

      if (batas_keluar !== undefined) {
        if (batas_keluar === null || batas_keluar === '') {
          updateFields.batas_keluar = null;
        } else {
          const parsedBatas = parseInt(batas_keluar, 10);
          if (!Number.isNaN(parsedBatas) && parsedBatas >= 0) {
            updateFields.batas_keluar = parsedBatas;
          }
        }
      }

      if (status !== undefined && ['draft', 'published', 'closed'].includes(status)) {
        updateFields.status = status;
      }

      if (Object.keys(updateFields).length > 0) {
        updateFields.updated_at = new Date();
        await col('quizzes').updateOne(
          { id_kuis: quizId },
          { $set: updateFields },
          { session }
        );
      }

      if (questions && Array.isArray(questions) && questions.length > 0) {
        await col('quiz_questions').deleteMany({ id_kuis: quizId }, { session });

        const now = new Date();
        for (let i = 0; i < questions.length; i++) {
          const q = questions[i];
          let questionId = q.id_soal ? Number(q.id_soal) : null;

          if (q.pertanyaan) {
            let jenisSoal = q.jenis_soal || 'pilihan_ganda';
            if (jenisSoal === 'esai' || jenisSoal === 'isian_singkat') jenisSoal = 'essai';
            const kunciJawaban =
              q.kunci_jawaban !== undefined && q.kunci_jawaban !== null && String(q.kunci_jawaban).trim() !== ''
                ? String(q.kunci_jawaban).trim()
                : '-';

            if (questionId) {
              await col('questions').updateOne(
                { id_soal: questionId },
                {
                  $set: {
                    pertanyaan: q.pertanyaan,
                    jenis_soal: jenisSoal,
                    kunci_jawaban: kunciJawaban,
                    pembahasan: q.pembahasan || null,
                    bisa_multiple_answer: jenisSoal === 'pilihan_ganda_multiple',
                    updated_at: now,
                  },
                },
                { session }
              );
              await col('question_options').deleteMany({ id_soal: questionId }, { session });
            } else {
              questionId = await getNextSequence('questions', session);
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
            }

            if ((jenisSoal === 'pilihan_ganda' || jenisSoal === 'pilihan_ganda_multiple') && Array.isArray(q.options)) {
              const optionDocs = [];
              for (let j = 0; j < q.options.length; j++) {
                const opt = q.options[j];
                const label = opt.label || opt.label_opsi || String.fromCharCode(65 + j);
                const teks = opt.teks ?? opt.teks_opsi ?? String(opt);
                const id_opsi = await getNextSequence('question_options', session);
                optionDocs.push({
                  id_opsi,
                  id_soal: questionId,
                  label_opsi: label,
                  teks_opsi: teks,
                  urutan: j + 1,
                });
              }
              if (optionDocs.length > 0) {
                await col('question_options').insertMany(optionDocs, { session });
              }
            }
          }

          if (questionId) {
            const id_kuis_soal = await getNextSequence('quiz_questions', session);
            await col('quiz_questions').insertOne(
              {
                id_kuis_soal,
                id_kuis: quizId,
                id_soal: questionId,
                bobot: q.bobot !== undefined ? Number(q.bobot) : 1.0,
                urutan: i + 1,
              },
              { session }
            );
          }
        }
      }
    });

    const updatedQuiz = await getQuizWithQuestions(quizId);

    res.json({
      success: true,
      message: 'Kuis berhasil diupdate',
      data: updatedQuiz,
    });
  } catch (error) {
    console.error('Update quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengupdate kuis',
      data: null,
    });
  }
}

// Delete quiz (teacher only)
export async function deleteQuiz(req, res) {
  try {
    const quizId = Number(req.params.id);
    const teacherId = Number(req.user.id_user);

    const quiz = await col('quizzes').findOne(
      { id_kuis: quizId },
      { projection: { id_kelas: 1 } }
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null,
      });
    }

    const classData = await col('classes').findOne(
      { id_kelas: quiz.id_kelas },
      { projection: { id_pengajar: 1 } }
    );

    if (!classData || classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk menghapus kuis ini',
        data: null,
      });
    }

    await transaction(async (session) => {
      await deleteQuizCascade(quizId, session);
    });

    res.json({
      success: true,
      message: 'Kuis berhasil dihapus',
      data: null,
    });
  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menghapus kuis',
      data: null,
    });
  }
}

// Publish quiz (teacher only)
export async function publishQuiz(req, res) {
  try {
    const quizId = Number(req.params.id);
    const teacherId = Number(req.user.id_user);

    const quiz = await col('quizzes').findOne(
      { id_kuis: quizId },
      { projection: { id_kelas: 1, status: 1 } }
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null,
      });
    }

    const classData = await col('classes').findOne(
      { id_kelas: quiz.id_kelas },
      { projection: { id_pengajar: 1 } }
    );

    if (!classData || classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kuis ini',
        data: null,
      });
    }

    if (quiz.status === 'published') {
      return res.status(400).json({
        success: false,
        message: 'Kuis sudah dipublikasikan',
        data: null,
      });
    }

    await col('quizzes').updateOne(
      { id_kuis: quizId },
      { $set: { status: 'published', updated_at: new Date() } }
    );

    await notifyQuizPublished(quizId);

    res.json({
      success: true,
      message: 'Kuis berhasil dipublikasikan',
      data: null,
    });
  } catch (error) {
    console.error('Publish quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mempublikasikan kuis',
      data: null,
    });
  }
}

// Close quiz (teacher only)
export async function closeQuiz(req, res) {
  try {
    const quizId = Number(req.params.id);
    const teacherId = Number(req.user.id_user);

    const quiz = await col('quizzes').findOne(
      { id_kuis: quizId },
      { projection: { id_kelas: 1, status: 1 } }
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null,
      });
    }

    const classData = await col('classes').findOne(
      { id_kelas: quiz.id_kelas },
      { projection: { id_pengajar: 1 } }
    );

    if (!classData || classData.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke kuis ini',
        data: null,
      });
    }

    await col('quizzes').updateOne(
      { id_kuis: quizId },
      { $set: { status: 'closed', updated_at: new Date() } }
    );

    res.json({
      success: true,
      message: 'Kuis berhasil ditutup',
      data: null,
    });
  } catch (error) {
    console.error('Close quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menutup kuis',
      data: null,
    });
  }
}

// Update quiz status freely between draft, published, and closed (teacher only)
export async function updateQuizStatus(req, res) {
  try {
    const quizId = Number(req.params.id);
    const { status } = req.body;
    const teacherId = Number(req.user.id_user);

    if (!['draft', 'published', 'closed'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status tidak valid. Pilihan: draft, published, atau closed',
        data: null,
      });
    }

    const quiz = await col('quizzes').findOne(
      { id_kuis: quizId },
      { projection: { id_kuis: 1, id_kelas: 1, status: 1 } }
    );

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Kuis tidak ditemukan',
        data: null,
      });
    }

    const classData = await col('classes').findOne(
      { id_kelas: quiz.id_kelas },
      { projection: { id_pengajar: 1 } }
    );

    if ((!classData || classData.id_pengajar !== teacherId) && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk mengubah status kuis ini',
        data: null,
      });
    }

    await col('quizzes').updateOne(
      { id_kuis: quizId },
      { $set: { status, updated_at: new Date() } }
    );

    if (status === 'published' && quiz.status !== 'published') {
      notifyQuizPublished(quizId).catch(() => {});
    }

    const statusText =
      status === 'published' ? 'dipublikasikan' : status === 'closed' ? 'ditutup' : 'diubah ke draft';

    res.json({
      success: true,
      message: `Kuis berhasil ${statusText}`,
      data: { id_kuis: quizId, status },
    });
  } catch (error) {
    console.error('Update quiz status error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengubah status kuis',
      data: null,
    });
  }
}

// Get open/class quizzes for student (with accurate summary stats)
export async function getOpenQuizzes(req, res) {
  try {
    const userId = Number(req.user.id_user);
    const { page = 1, limit = 10, search, include_all } = req.query;
    const showAllNonDraft = include_all === 'true' || include_all === '1';

    const memberships = await col('class_members')
      .find({ id_user: userId }, { projection: { id_kelas: 1 } })
      .toArray();
    const memberClassIds = memberships.map((m) => m.id_kelas);

    const userClasses =
      memberClassIds.length === 0
        ? []
        : await col('classes')
            .find(
              { id_kelas: { $in: memberClassIds } },
              { projection: { _id: 0, id_kelas: 1, nama_kelas: 1, created_at: 1 } }
            )
            .sort({ created_at: -1 })
            .toArray();

    if (userClasses.length === 0) {
      return res.json({
        success: true,
        message: 'Tidak ada kuis yang tersedia',
        data: {
          quizzes: [],
          enrolled_classes: [],
          summary: {
            total_quizzes: 0,
            available_quizzes: 0,
            total_classes: 0,
          },
          pagination: {
            current_page: 1,
            per_page: parseInt(limit) || 10,
            total: 0,
            total_pages: 0,
          },
        },
      });
    }

    const classIds = userClasses.map((c) => c.id_kelas);
    const classNameMap = new Map(userClasses.map((c) => [c.id_kelas, c.nama_kelas]));
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 10);
    const offset = (pageNum - 1) * limitNum;
    const now = new Date();

    const [allClassQuizzes, userAttempts] = await Promise.all([
      col('quizzes')
        .find({ id_kelas: { $in: classIds }, status: { $in: ['published', 'closed'] } })
        .toArray(),
      col('quiz_attempts')
        .find({ id_user: userId, status: { $in: ['submitted', 'graded'] } })
        .sort({ id_percobaan: -1 })
        .toArray(),
    ]);

    const completedByQuiz = new Map();
    const lastScoreByQuiz = new Map();
    for (const att of userAttempts) {
      completedByQuiz.set(att.id_kuis, (completedByQuiz.get(att.id_kuis) || 0) + 1);
      if (!lastScoreByQuiz.has(att.id_kuis)) {
        lastScoreByQuiz.set(att.id_kuis, att.skor ?? null);
      }
    }

    let availableQuizCount = 0;
    for (const q of allClassQuizzes) {
      const startOk = !q.waktu_mulai || new Date(q.waktu_mulai) <= now;
      const endOk = !q.waktu_selesai || new Date(q.waktu_selesai) > now;
      const completedCount = completedByQuiz.get(q.id_kuis) || 0;
      const retryOk = Boolean(q.bisa_coba_ulang) || completedCount === 0;
      if (q.status === 'published' && startOk && endOk && retryOk) {
        availableQuizCount++;
      }
    }

    let filtered = allClassQuizzes.filter((q) => {
      if (!showAllNonDraft) {
        if (q.status !== 'published') return false;
        if (q.waktu_selesai && new Date(q.waktu_selesai) <= now) return false;
      }
      if (search) {
        const s = String(search).toLowerCase();
        const namaKelas = (classNameMap.get(q.id_kelas) || '').toLowerCase();
        const matchJudul = (q.judul || '').toLowerCase().includes(s);
        const matchDesk = (q.deskripsi || '').toLowerCase().includes(s);
        const matchKelas = namaKelas.includes(s);
        if (!matchJudul && !matchDesk && !matchKelas) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      const aOpen = a.status === 'published' && (!a.waktu_selesai || new Date(a.waktu_selesai) > now) ? 1 : 0;
      const bOpen = b.status === 'published' && (!b.waktu_selesai || new Date(b.waktu_selesai) > now) ? 1 : 0;
      if (aOpen !== bOpen) return bOpen - aOpen;

      const aEnd = a.waktu_selesai ? new Date(a.waktu_selesai).getTime() : Number.MAX_SAFE_INTEGER;
      const bEnd = b.waktu_selesai ? new Date(b.waktu_selesai).getTime() : Number.MAX_SAFE_INTEGER;
      if (aEnd !== bEnd) return aEnd - bEnd;

      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    const total = filtered.length;
    const pagedQuizzes = filtered.slice(offset, offset + limitNum);

    const pagedQuizIds = pagedQuizzes.map((q) => q.id_kuis);
    const qqCounts =
      pagedQuizIds.length === 0
        ? []
        : await col('quiz_questions')
            .aggregate([
              { $match: { id_kuis: { $in: pagedQuizIds } } },
              { $group: { _id: '$id_kuis', count: { $sum: 1 } } },
            ])
            .toArray();
    const soalCountMap = new Map(qqCounts.map((c) => [c._id, c.count]));

    const formattedQuizzes = pagedQuizzes.map((quiz) => {
      const completedCount = completedByQuiz.get(quiz.id_kuis) || 0;
      const startOk = !quiz.waktu_mulai || new Date(quiz.waktu_mulai) <= now;
      const endOk = !quiz.waktu_selesai || new Date(quiz.waktu_selesai) > now;
      const isOpen = quiz.status === 'published' && startOk && endOk;
      const canAttempt = isOpen && (Boolean(quiz.bisa_coba_ulang) || completedCount === 0);
      const sisaWaktu = quiz.waktu_selesai
        ? Math.trunc((new Date(quiz.waktu_selesai).getTime() - now.getTime()) / 60000)
        : null;

      return {
        id_kuis: quiz.id_kuis,
        id_kelas: quiz.id_kelas,
        judul: quiz.judul,
        deskripsi: quiz.deskripsi,
        status: quiz.status,
        durasi_menit: quiz.durasi_menit,
        waktu_mulai: quiz.waktu_mulai,
        waktu_selesai: quiz.waktu_selesai,
        bisa_coba_ulang: quiz.bisa_coba_ulang,
        tampilkan_jawaban: quiz.tampilkan_jawaban,
        tampilkan_pembahasan: quiz.tampilkan_pembahasan,
        memerlukan_kode: quiz.memerlukan_kode,
        created_at: quiz.created_at,
        nama_kelas: classNameMap.get(quiz.id_kelas) || null,
        sisa_waktu: sisaWaktu,
        sudah_dikerjakan: completedCount,
        skor_terakhir: lastScoreByQuiz.get(quiz.id_kuis) ?? null,
        total_soal: soalCountMap.get(quiz.id_kuis) || 0,
        status_kuis: isOpen ? 'terbuka' : 'ditutup',
        bisa_dikerjakan: canAttempt,
      };
    });

    res.json({
      success: true,
      message: 'Daftar kuis terbuka berhasil diambil',
      data: {
        quizzes: formattedQuizzes,
        enrolled_classes: userClasses.map(({ id_kelas, nama_kelas }) => ({ id_kelas, nama_kelas })),
        summary: {
          total_quizzes: allClassQuizzes.length,
          available_quizzes: availableQuizCount,
          total_classes: userClasses.length,
        },
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total,
          total_pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Get open quizzes error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil daftar kuis terbuka',
      data: null,
      error: error.message,
    });
  }
}

// Get quiz questions (for quiz attempt)
export async function getQuizQuestions(req, res) {
  try {
    const quizId = Number(req.params.id);
    const userId = Number(req.user.id_user);

    const quiz = await getQuizWithQuestions(quizId);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: 'Quiz tidak ditemukan',
      });
    }

    const accessCheck = await col('class_members').findOne(
      { id_kelas: quiz.id_kelas, id_user: userId },
      { projection: { id_anggota: 1 } }
    );

    if (!accessCheck) {
      const isTeacher = await col('classes').findOne(
        { id_kelas: quiz.id_kelas, id_pengajar: userId },
        { projection: { id_kelas: 1 } }
      );

      if (!isTeacher) {
        return res.status(403).json({
          success: false,
          message: 'Anda tidak memiliki akses ke quiz ini',
        });
      }
    }

    const questions = quiz.questions.map((q) => {
      const questionObj = {
        id_soal: q.id_soal,
        pertanyaan: q.pertanyaan,
        jenis_soal: q.jenis_soal,
        bobot: q.bobot,
        urutan: q.urutan,
      };

      if (q.options && q.options.length > 0) {
        questionObj.options = q.options.map((opt) => ({
          id_opsi: opt.id_opsi,
          label_opsi: opt.label_opsi,
          teks_opsi: opt.teks_opsi,
          urutan: opt.urutan,
        }));
      }

      return questionObj;
    });

    res.json({
      success: true,
      data: questions,
    });
  } catch (error) {
    console.error('Error in getQuizQuestions:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan server',
      error: error.message,
    });
  }
}
