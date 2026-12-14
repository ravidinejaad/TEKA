import { query } from './src/database/connection.js';

async function debug() {
  try {
    console.log('Checking benar_salah questions...\n');
    
    // Get benar_salah questions
    const questions = await query(
      `SELECT id_soal, pertanyaan, kunci_jawaban 
       FROM questions 
       WHERE jenis_soal = 'benar_salah' 
       LIMIT 5`
    );
    
    for (const q of questions) {
      console.log(`\nQuestion ${q.id_soal}: ${q.pertanyaan}`);
      console.log(`Correct answer (kunci): "${q.kunci_jawaban}"`);
      
      const options = await query(
        'SELECT label_opsi, teks_opsi FROM question_options WHERE id_soal = ? ORDER BY urutan',
        [q.id_soal]
      );
      
      if (options.length === 0) {
        console.log('⚠️ NO OPTIONS FOUND IN DATABASE');
      } else {
        console.log('Options:');
        options.forEach(opt => {
          console.log(`  ${opt.label_opsi}: "${opt.teks_opsi}"`);
        });
      }
      
      // Check student answers
      const answers = await query(
        `SELECT qa.jawaban, qa.is_benar 
         FROM quiz_answers qa 
         WHERE qa.id_soal = ? 
         LIMIT 3`,
        [q.id_soal]
      );
      
      if (answers.length > 0) {
        console.log('Student answers:');
        answers.forEach(ans => {
          console.log(`  "${ans.jawaban}" → ${ans.is_benar ? '✓ CORRECT' : '✗ WRONG'}`);
        });
      }
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

debug();
