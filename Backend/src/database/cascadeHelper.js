import { col } from './connection.js';

/**
 * Delete a question and all dependent rows (question_options, quiz_questions, quiz_answers)
 */
export async function deleteQuestionCascade(questionId, session = null) {
  const qid = Number(questionId);
  const opts = session ? { session } : {};

  await col('question_options').deleteMany({ id_soal: qid }, opts);
  await col('quiz_questions').deleteMany({ id_soal: qid }, opts);
  await col('quiz_answers').deleteMany({ id_soal: qid }, opts);
  await col('questions').deleteOne({ id_soal: qid }, opts);
}

/**
 * Delete a quiz and all dependent rows (quiz_questions, quiz_attempts, quiz_answers)
 */
export async function deleteQuizCascade(quizId, session = null) {
  const qzid = Number(quizId);
  const opts = session ? { session } : {};

  const attempts = await col('quiz_attempts')
    .find({ id_kuis: qzid }, { projection: { id_percobaan: 1 }, ...opts })
    .toArray();
  const attemptIds = attempts.map((a) => a.id_percobaan);

  if (attemptIds.length > 0) {
    await col('quiz_answers').deleteMany({ id_percobaan: { $in: attemptIds } }, opts);
  }
  await col('quiz_attempts').deleteMany({ id_kuis: qzid }, opts);
  await col('quiz_questions').deleteMany({ id_kuis: qzid }, opts);
  await col('quizzes').deleteOne({ id_kuis: qzid }, opts);
}

/**
 * Delete a class and all dependent rows (class_members, quizzes & children)
 */
export async function deleteClassCascade(classId, session = null) {
  const cid = Number(classId);
  const opts = session ? { session } : {};

  const quizzes = await col('quizzes')
    .find({ id_kelas: cid }, { projection: { id_kuis: 1 }, ...opts })
    .toArray();

  for (const q of quizzes) {
    await deleteQuizCascade(q.id_kuis, session);
  }

  await col('class_members').deleteMany({ id_kelas: cid }, opts);
  await col('classes').deleteOne({ id_kelas: cid }, opts);
}

/**
 * Delete a user and dependent rows (excluding classes; caller must enforce/reassign teacher classes)
 */
export async function deleteUserCascade(userId, session = null) {
  const uid = Number(userId);
  const opts = session ? { session } : {};

  await col('class_members').deleteMany({ id_user: uid }, opts);
  await col('notifications').deleteMany({ id_user: uid }, opts);
  await col('password_reset_tokens').deleteMany({ id_user: uid }, opts);

  const attempts = await col('quiz_attempts')
    .find({ id_user: uid }, { projection: { id_percobaan: 1 }, ...opts })
    .toArray();
  const attemptIds = attempts.map((a) => a.id_percobaan);
  if (attemptIds.length > 0) {
    await col('quiz_answers').deleteMany({ id_percobaan: { $in: attemptIds } }, opts);
  }
  await col('quiz_attempts').deleteMany({ id_user: uid }, opts);

  const questions = await col('questions')
    .find({ id_pengajar: uid }, { projection: { id_soal: 1 }, ...opts })
    .toArray();
  for (const q of questions) {
    await deleteQuestionCascade(q.id_soal, session);
  }

  await col('users').deleteOne({ id_user: uid }, opts);
}
