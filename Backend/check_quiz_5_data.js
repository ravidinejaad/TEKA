import { query, queryOne } from './src/database/connection.js';

async function checkQuiz5() {
  try {
    console.log('Checking Quiz 5 data...\n');

    // Check if quiz exists
    const quiz = await queryOne(
      'SELECT id_kuis, judul FROM quizzes WHERE id_kuis = 5',
      []
    );
    console.log('Quiz:', quiz);

    // Check questions
    const questions = await query(
      `SELECT qq.id_kuis_soal, qq.id_soal, q.pertanyaan
       FROM quiz_questions qq
       JOIN questions q ON qq.id_soal = q.id_soal
       WHERE qq.id_kuis = 5`,
      []
    );
    console.log('Questions for quiz 5:', questions.length);
    questions.forEach((q, i) => {
      console.log(`  ${i + 1}. ${q.pertanyaan?.substring(0, 40)}...`);
    });

    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

checkQuiz5();
