import { query, queryOne } from './src/database/connection.js';

async function testGrading() {
  try {
    console.log('Testing grading logic...\n');
    
    // Get a recent attempt
    const attempt = await queryOne(
      `SELECT id_percobaan, id_user, skor 
       FROM quiz_attempts 
       WHERE status = 'graded' 
       ORDER BY id_percobaan DESC 
       LIMIT 1`
    );
    
    if (!attempt) {
      console.log('No graded attempts found');
      return;
    }
    
    console.log(`Testing attempt #${attempt.id_percobaan} (Score: ${attempt.skor})\n`);
    
    // Get all answers with grading details
    const answers = await query(
      `SELECT 
        qa.id_soal,
        qa.jawaban as student_answer,
        qa.is_benar,
        qa.poin,
        q.jenis_soal,
        q.kunci_jawaban as correct_answer,
        q.pertanyaan
       FROM quiz_answers qa
       JOIN questions q ON qa.id_soal = q.id_soal
       WHERE qa.id_percobaan = ?
       ORDER BY qa.id_soal`,
      [attempt.id_percobaan]
    );
    
    console.log('Question | Type | Student Answer | Correct Answer | Graded | Points');
    console.log('---------|------|----------------|----------------|--------|-------');
    
    for (const ans of answers) {
      console.log(
        `Q${ans.id_soal}`.padEnd(9) + '| ' +
        ans.jenis_soal.padEnd(5) + '| ' +
        (ans.student_answer || '(empty)').substring(0, 14).padEnd(15) + '| ' +
        (ans.correct_answer || '').substring(0, 14).padEnd(15) + '| ' +
        (ans.is_benar ? '✓' : '✗').padEnd(7) + '| ' +
        (ans.poin || 0)
      );
    }
    
    const totalCorrect = answers.filter(a => a.is_benar).length;
    console.log(`\nTotal: ${totalCorrect}/${answers.length} correct`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

testGrading();
