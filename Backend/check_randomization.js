import { query } from './src/database/connection.js';

async function checkRandomization() {
  try {
    console.log('Checking quiz randomization settings...\n');
    
    const quizzes = await query(
      'SELECT id_kuis, judul, acak_soal, acak_opsi FROM quizzes ORDER BY id_kuis DESC LIMIT 10'
    );
    
    console.log('Quiz ID | Title | acak_soal | acak_opsi | Types');
    console.log('--------|-------|-----------|-----------|-------');
    
    for (const quiz of quizzes) {
      console.log(
        quiz.id_kuis.toString().padEnd(8) + '| ' +
        (quiz.judul || '').substring(0, 20).padEnd(22) + '| ' +
        String(quiz.acak_soal).padEnd(10) + '| ' +
        String(quiz.acak_opsi).padEnd(10) + '| ' +
        typeof quiz.acak_soal + '/' + typeof quiz.acak_opsi
      );
    }
    
    console.log('\n✓ Check complete');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkRandomization();
