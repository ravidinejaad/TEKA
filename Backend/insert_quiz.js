import { query, queryOne } from './src/database/connection.js';

async function insertQuizData() {
  try {
    console.log('Inserting quiz data...\n');

    // 1. Create class jika belum ada
    await query(`
      INSERT IGNORE INTO classes (id_pengajar, nama_kelas, kode_kelas, deskripsi) 
      VALUES (2, 'Kelas IPA 1', 'IPA001', 'Kelas IPA batch pertama')
    `);
    console.log('✅ Class created/verified');

    // 2. Get class ID
    const classData = await queryOne('SELECT id_kelas FROM classes WHERE kode_kelas = "IPA001" LIMIT 1', []);
    const classId = classData.id_kelas;
    console.log(`✅ Class ID: ${classId}`);

    // 3. Add user 3 to class jika belum
    await query('INSERT IGNORE INTO class_members (id_kelas, id_user) VALUES (?, ?)', [classId, 3]);
    console.log('✅ User 3 (Andi Wijaya) added to class');

    // 4. Create QUIZ TERBUKA
    const result = await query(`
      INSERT INTO quizzes (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan)
      VALUES (?, ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 2 HOUR), ?, ?, ?, ?)
    `, [
      classId,
      'Quiz Pengetahuan Umum',
      'Kuis tentang pengetahuan dasar Indonesia',
      30,
      'published',
      1,
      1,
      1
    ]);
    
    const quizId = result.insertId;
    console.log(`✅ Quiz created with ID: ${quizId}`);

    // 5. Add questions to quiz
    await query('INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES (?, ?, ?, ?)', [quizId, 1, 1.0, 1]);
    await query('INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES (?, ?, ?, ?)', [quizId, 2, 1.0, 2]);
    await query('INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES (?, ?, ?, ?)', [quizId, 3, 1.0, 3]);
    console.log('✅ 3 questions added to quiz');

    // 6. Verify quiz
    const quiz = await queryOne('SELECT * FROM quizzes WHERE id_kuis = ?', [quizId]);
    console.log('\n✅ Quiz Data:');
    console.log(`   - ID: ${quiz.id_kuis}`);
    console.log(`   - Judul: ${quiz.judul}`);
    console.log(`   - Status: ${quiz.status}`);
    console.log(`   - Waktu selesai: ${quiz.waktu_selesai}`);
    console.log(`   - Bisa diakses: YES (waktu belum habis)`);

    console.log('\n✅ User yang bisa akses:');
    const members = await query(`
      SELECT u.id_user, u.nama, u.email FROM users u 
      JOIN class_members cm ON u.id_user = cm.id_user 
      WHERE cm.id_kelas = ?
    `, [classId]);
    
    members.forEach(m => {
      console.log(`   - ${m.nama} (${m.email})`);
    });

    console.log('\n✅ SETUP SELESAI! Quiz siap diakses.');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

insertQuizData();
