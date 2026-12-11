import { query, queryOne } from './src/database/connection.js';

async function checkQuiz() {
  try {
    console.log('Checking quizzes in database...\n');

    // Check all quizzes
    const allQuizzes = await query('SELECT id_kuis, judul, status, waktu_selesai FROM quizzes');
    console.log('Total quizzes:', allQuizzes.length);
    console.log('Quizzes:');
    allQuizzes.forEach(q => {
      console.log(`  - ID: ${q.id_kuis}, Judul: ${q.judul}, Status: ${q.status}, Waktu Selesai: ${q.waktu_selesai}`);
    });

    console.log('\n---\n');

    // Check specific quiz 3
    const quiz3 = await queryOne('SELECT * FROM quizzes WHERE id_kuis = 3');
    console.log('Quiz ID 3:', quiz3);

    console.log('\n---\n');

    // Check class membership
    const members = await query('SELECT * FROM class_members');
    console.log('Class members:', members);

    console.log('\n---\n');

    // Check open quizzes (published and not ended)
    const openQuizzes = await query(`
      SELECT q.id_kuis, q.judul, q.status, q.waktu_selesai, 
             TIMESTAMPDIFF(MINUTE, NOW(), q.waktu_selesai) as sisa_waktu
      FROM quizzes q
      WHERE q.status = 'published' AND q.waktu_selesai > NOW()
    `);
    console.log('Open quizzes (should be accessible):');
    openQuizzes.forEach(q => {
      console.log(`  - ID: ${q.id_kuis}, Judul: ${q.judul}, Sisa: ${q.sisa_waktu} menit`);
    });

    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

checkQuiz();
