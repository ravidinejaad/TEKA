import { query, queryOne } from './src/database/connection.js';

async function createNewQuiz() {
  try {
    console.log('Creating new quiz for Kelas IPA 1...\n');

    // 1. Find Kelas IPA 1
    const kelas = await queryOne(
      "SELECT id_kelas FROM classes WHERE nama_kelas = 'Kelas IPA 1' LIMIT 1",
      []
    );

    if (!kelas) {
      console.error('❌ Kelas IPA 1 tidak ditemukan');
      process.exit(1);
    }

    const klasId = kelas.id_kelas;
    console.log(`✅ Found Kelas IPA 1 (ID: ${klasId})`);

    // 2. Create quiz yang terbuka sekarang dan berakhir 2 jam dari sekarang
    const now = new Date();
    const endTime = new Date(now.getTime() + 2 * 60 * 60 * 1000); // 2 jam dari sekarang

    const result = await query(
      `INSERT INTO quizzes (
        id_kelas, judul, deskripsi, durasi_menit, 
        waktu_mulai, waktu_selesai, status, 
        bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        klasId,
        'Quiz Sains Terbuka',
        'Kuis sains yang sudah dibuka dan bisa diakses sekarang',
        45,
        now,
        endTime,
        'published',
        true,
        true,
        true
      ]
    );

    const quizId = result.insertId;
    console.log(`✅ Quiz created with ID: ${quizId}`);

    // 3. Add questions to quiz
    const questions = await query(
      'SELECT id_soal FROM questions LIMIT 3',
      []
    );

    for (let i = 0; i < questions.length; i++) {
      await query(
        'INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES (?, ?, ?, ?)',
        [quizId, questions[i].id_soal, 1.0, i + 1]
      );
    }

    console.log(`✅ Added ${questions.length} questions to quiz`);

    // 4. Verify quiz
    const newQuiz = await queryOne(
      `SELECT q.id_kuis, q.judul, q.status, q.waktu_selesai,
              TIMESTAMPDIFF(MINUTE, NOW(), q.waktu_selesai) as sisa_waktu
       FROM quizzes q WHERE q.id_kuis = ?`,
      [quizId]
    );

    console.log('\n✅ Quiz Details:');
    console.log(`   ID: ${newQuiz.id_kuis}`);
    console.log(`   Judul: ${newQuiz.judul}`);
    console.log(`   Status: ${newQuiz.status}`);
    console.log(`   Sisa waktu: ${newQuiz.sisa_waktu} menit`);
    console.log(`   Waktu selesai: ${newQuiz.waktu_selesai}`);

    console.log('\n✅ Quiz sudah dibuka! Silakan akses di aplikasi.');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

createNewQuiz();
