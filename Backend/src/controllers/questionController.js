import { col, getNextSequence, transaction, escapeRegex } from '../database/connection.js';
import { deleteQuestionCascade } from '../database/cascadeHelper.js';

// Create question (teacher only)
export async function createQuestion(req, res) {
  try {
    const teacherId = Number(req.user.id_user);
    const { pertanyaan, jenis_soal, kunci_jawaban, pembahasan, options, multiple_choice } = req.body;

    const questionId = await transaction(async (session) => {
      const id_soal = await getNextSequence('questions', session);
      const now = new Date();

      await col('questions').insertOne(
        {
          id_soal,
          id_pengajar: teacherId,
          pertanyaan,
          jenis_soal,
          multiple_choice: Boolean(multiple_choice),
          bisa_multiple_answer: jenis_soal === 'pilihan_ganda_multiple' || Boolean(multiple_choice),
          kunci_jawaban,
          pembahasan: pembahasan || null,
          created_at: now,
          updated_at: now,
        },
        { session }
      );

      if (options && options.length > 0 && (jenis_soal === 'pilihan_ganda' || jenis_soal === 'pilihan_ganda_multiple')) {
        const optionDocs = [];
        for (let i = 0; i < options.length; i++) {
          const id_opsi = await getNextSequence('question_options', session);
          optionDocs.push({
            id_opsi,
            id_soal,
            label_opsi: String.fromCharCode(65 + i),
            teks_opsi: options[i],
            urutan: i + 1,
          });
        }
        await col('question_options').insertMany(optionDocs, { session });
      }

      return id_soal;
    });

    const question = await getQuestionWithOptions(questionId);

    res.status(201).json({
      success: true,
      message: 'Soal berhasil dibuat',
      data: question,
    });
  } catch (error) {
    console.error('Create question error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat membuat soal',
      data: null,
    });
  }
}

// Get question with options helper
async function getQuestionWithOptions(questionId) {
  const qid = Number(questionId);
  const question = await col('questions').findOne(
    { id_soal: qid },
    {
      projection: {
        _id: 0,
        id_soal: 1,
        id_pengajar: 1,
        pertanyaan: 1,
        jenis_soal: 1,
        kunci_jawaban: 1,
        pembahasan: 1,
        multiple_choice: 1,
        created_at: 1,
      },
    }
  );

  if (!question) return null;

  const options = await col('question_options')
    .find({ id_soal: qid }, { projection: { _id: 0, id_opsi: 1, label_opsi: 1, teks_opsi: 1 } })
    .sort({ urutan: 1 })
    .toArray();

  return {
    ...question,
    options: options || [],
  };
}

// Get all teacher's questions
export async function getTeacherQuestions(req, res) {
  try {
    const teacherId = Number(req.user.id_user);
    const { page = 1, limit = 10, jenis_soal, search } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 10);
    const offset = (pageNum - 1) * limitNum;

    const filter = { id_pengajar: teacherId };
    if (jenis_soal) filter.jenis_soal = jenis_soal;
    if (search) filter.pertanyaan = { $regex: escapeRegex(search), $options: 'i' };

    const [total, questions] = await Promise.all([
      col('questions').countDocuments(filter),
      col('questions')
        .find(filter, {
          projection: {
            _id: 0,
            id_soal: 1,
            pertanyaan: 1,
            jenis_soal: 1,
            kunci_jawaban: 1,
            pembahasan: 1,
            multiple_choice: 1,
            created_at: 1,
          },
        })
        .sort({ created_at: -1 })
        .skip(offset)
        .limit(limitNum)
        .toArray(),
    ]);

    const questionIds = questions.map((q) => q.id_soal);
    const allOptions =
      questionIds.length === 0
        ? []
        : await col('question_options')
            .find(
              { id_soal: { $in: questionIds } },
              { projection: { _id: 0, id_soal: 1, id_opsi: 1, label_opsi: 1, teks_opsi: 1, urutan: 1 } }
            )
            .sort({ urutan: 1 })
            .toArray();

    const optionsByQuestion = new Map();
    for (const opt of allOptions) {
      if (!optionsByQuestion.has(opt.id_soal)) optionsByQuestion.set(opt.id_soal, []);
      optionsByQuestion.get(opt.id_soal).push({
        id_opsi: opt.id_opsi,
        label_opsi: opt.label_opsi,
        teks_opsi: opt.teks_opsi,
      });
    }

    const questionsWithOptions = questions.map((q) => ({
      ...q,
      options: optionsByQuestion.get(q.id_soal) || [],
    }));

    res.json({
      success: true,
      message: 'Daftar soal berhasil diambil',
      data: {
        questions: questionsWithOptions,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total,
          total_pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil daftar soal',
      data: null,
    });
  }
}

// Get question detail
export async function getQuestionDetail(req, res) {
  try {
    const questionId = Number(req.params.id);
    const userId = Number(req.user.id_user);

    const question = await col('questions').findOne(
      { id_soal: questionId },
      {
        projection: {
          _id: 0,
          id_soal: 1,
          id_pengajar: 1,
          pertanyaan: 1,
          jenis_soal: 1,
          kunci_jawaban: 1,
          pembahasan: 1,
        },
      }
    );

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Soal tidak ditemukan',
        data: null,
      });
    }

    if (req.user.role === 'teacher' && question.id_pengajar !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses ke soal ini',
        data: null,
      });
    }

    const options = await col('question_options')
      .find({ id_soal: questionId }, { projection: { _id: 0, id_opsi: 1, label_opsi: 1, teks_opsi: 1 } })
      .sort({ urutan: 1 })
      .toArray();

    res.json({
      success: true,
      message: 'Detail soal berhasil diambil',
      data: {
        ...question,
        options: options || [],
      },
    });
  } catch (error) {
    console.error('Get question detail error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil detail soal',
      data: null,
    });
  }
}

// Update question (teacher only)
export async function updateQuestion(req, res) {
  try {
    const questionId = Number(req.params.id);
    const teacherId = Number(req.user.id_user);
    const { pertanyaan, jenis_soal, kunci_jawaban, pembahasan, options, multiple_choice } = req.body;

    const question = await col('questions').findOne(
      { id_soal: questionId },
      { projection: { id_pengajar: 1 } }
    );

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Soal tidak ditemukan',
        data: null,
      });
    }

    if (question.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk mengubah soal ini',
        data: null,
      });
    }

    await transaction(async (session) => {
      const updateFields = {};
      if (pertanyaan) updateFields.pertanyaan = pertanyaan;
      if (jenis_soal) updateFields.jenis_soal = jenis_soal;
      if (kunci_jawaban) updateFields.kunci_jawaban = kunci_jawaban;
      if (pembahasan !== undefined) updateFields.pembahasan = pembahasan || null;
      if (multiple_choice !== undefined) {
        updateFields.multiple_choice = Boolean(multiple_choice);
        updateFields.bisa_multiple_answer =
          jenis_soal === 'pilihan_ganda_multiple' || Boolean(multiple_choice);
      }

      if (Object.keys(updateFields).length > 0) {
        updateFields.updated_at = new Date();
        await col('questions').updateOne(
          { id_soal: questionId },
          { $set: updateFields },
          { session }
        );
      }

      if (options && options.length > 0 && (jenis_soal === 'pilihan_ganda' || jenis_soal === 'pilihan_ganda_multiple')) {
        await col('question_options').deleteMany({ id_soal: questionId }, { session });

        const optionDocs = [];
        for (let i = 0; i < options.length; i++) {
          const id_opsi = await getNextSequence('question_options', session);
          optionDocs.push({
            id_opsi,
            id_soal: questionId,
            label_opsi: String.fromCharCode(65 + i),
            teks_opsi: options[i],
            urutan: i + 1,
          });
        }
        await col('question_options').insertMany(optionDocs, { session });
      }
    });

    const updatedQuestion = await getQuestionWithOptions(questionId);

    res.json({
      success: true,
      message: 'Soal berhasil diupdate',
      data: updatedQuestion,
    });
  } catch (error) {
    console.error('Update question error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengupdate soal',
      data: null,
    });
  }
}

// Delete question (teacher only)
export async function deleteQuestion(req, res) {
  try {
    const questionId = Number(req.params.id);
    const teacherId = Number(req.user.id_user);

    const question = await col('questions').findOne(
      { id_soal: questionId },
      { projection: { id_pengajar: 1 } }
    );

    if (!question) {
      return res.status(404).json({
        success: false,
        message: 'Soal tidak ditemukan',
        data: null,
      });
    }

    if (question.id_pengajar !== teacherId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk menghapus soal ini',
        data: null,
      });
    }

    await transaction(async (session) => {
      await deleteQuestionCascade(questionId, session);
    });

    res.json({
      success: true,
      message: 'Soal berhasil dihapus',
      data: null,
    });
  } catch (error) {
    console.error('Delete question error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menghapus soal',
      data: null,
    });
  }
}

// Search questions (for quiz creation)
export async function searchQuestions(req, res) {
  try {
    const teacherId = Number(req.user.id_user);
    const { search, jenis_soal, page = 1, limit = 10 } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 10);
    const offset = (pageNum - 1) * limitNum;

    const filter = { id_pengajar: teacherId };
    if (search) filter.pertanyaan = { $regex: escapeRegex(search), $options: 'i' };
    if (jenis_soal) filter.jenis_soal = jenis_soal;

    const [total, questions] = await Promise.all([
      col('questions').countDocuments(filter),
      col('questions')
        .find(filter, { projection: { _id: 0, id_soal: 1, pertanyaan: 1, jenis_soal: 1 } })
        .sort({ created_at: -1 })
        .skip(offset)
        .limit(limitNum)
        .toArray(),
    ]);

    res.json({
      success: true,
      message: 'Hasil pencarian soal berhasil diambil',
      data: {
        questions,
        pagination: {
          current_page: pageNum,
          per_page: limitNum,
          total,
          total_pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Search questions error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mencari soal',
      data: null,
    });
  }
}
