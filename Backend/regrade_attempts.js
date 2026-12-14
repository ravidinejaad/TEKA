import { query } from './src/database/connection.js';

async function regrade() {
  try {
    console.log('Re-grading recent attempts with benar_salah questions...\n');
    
    // Get attempts that have benar_salah answers
    const recentAttempts = await query(
      `SELECT id_percobaan FROM quiz_attempts WHERE status = 'graded' ORDER BY id_percobaan DESC LIMIT 10`
    );
    
    if (recentAttempts.length === 0) {
      console.log('No graded attempts found');
      process.exit(0);
    }
    
    const attemptIds = recentAttempts.map(a => a.id_percobaan);
    
    const attempts = await query(
      `SELECT DISTINCT qa.id_percobaan
       FROM quiz_answers qa
       JOIN questions q ON qa.id_soal = q.id_soal
       WHERE q.jenis_soal = 'benar_salah'
       AND qa.id_percobaan IN (${attemptIds.join(',')})`
    );
    
    console.log(`Found ${attempts.length} attempts to re-grade`);
    
    for (const att of attempts) {
      console.log(`\nRe-grading attempt #${att.id_percobaan}...`);
      
      // Re-run grading logic (copy from gradeQuiz function)
      const questions = await query(
        `SELECT qq.id_soal, qq.bobot, q.jenis_soal, q.kunci_jawaban
         FROM quiz_questions qq
         JOIN questions q ON q.id_soal = qq.id_soal
         WHERE qq.id_kuis = (SELECT id_kuis FROM quiz_attempts WHERE id_percobaan = ?)`,
        [att.id_percobaan]
      );

      let totalScore = 0;
      let totalWeight = 0;
      let fixed = 0;

      for (const question of questions) {
        totalWeight += parseFloat(question.bobot);

        const studentAnswer = await query(
          'SELECT id_jawaban, jawaban FROM quiz_answers WHERE id_percobaan = ? AND id_soal = ?',
          [att.id_percobaan, question.id_soal]
        );

        if (studentAnswer && studentAnswer.length > 0) {
          const ans = studentAnswer[0];
          
          let options = await query(
            'SELECT id_opsi, label_opsi, teks_opsi FROM question_options WHERE id_soal = ?',
            [question.id_soal]
          );

          // Auto-generate for benar_salah if no options
          if ((!options || options.length === 0) && question.jenis_soal === 'benar_salah') {
            options = [
              { label_opsi: 'A', teks_opsi: 'Benar' },
              { label_opsi: 'B', teks_opsi: 'Salah' }
            ];
          }

          // Re-grade
          const isCorrect = gradeAnswer(
            ans.jawaban,
            question.kunci_jawaban,
            question.jenis_soal,
            options
          );

          const baseWeight = parseFloat(question.bobot);
          let poin = 0;
          
          if (isCorrect) {
            if (question.jenis_soal === 'essai') {
              poin = baseWeight * 0.5;
            } else {
              poin = baseWeight;
            }
            totalScore += poin;
          }

          // Update if changed
          await query(
            'UPDATE quiz_answers SET is_benar = ?, poin = ? WHERE id_jawaban = ?',
            [isCorrect, poin, ans.id_jawaban]
          );
          
          if (isCorrect) fixed++;
        }
      }

      const finalScore = totalWeight > 0 ? Math.round((totalScore / totalWeight) * 100) : 0;
      
      await query(
        'UPDATE quiz_attempts SET skor = ? WHERE id_percobaan = ?',
        [finalScore, att.id_percobaan]
      );
      
      console.log(`  Fixed ${fixed} answers, new score: ${finalScore}`);
    }
    
    console.log('\n✅ Re-grading complete!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

// Copy gradeAnswer function
function gradeAnswer(studentAnswer, correctAnswer, questionType, options = []) {
  if (studentAnswer === undefined || studentAnswer === null || correctAnswer === undefined || correctAnswer === null) {
    return false;
  }

  const sAns = String(studentAnswer).trim();
  const cAns = String(correctAnswer).trim();
  const sAnsLower = sAns.toLowerCase();
  const cAnsLower = cAns.toLowerCase();

  if (sAnsLower === cAnsLower) return true;

  // Handle benar_salah
  if (questionType === 'benar_salah') {
    let benarSalahOptions = options;
    if (!options || options.length === 0) {
      benarSalahOptions = [
        { label_opsi: 'A', teks_opsi: 'Benar' },
        { label_opsi: 'B', teks_opsi: 'Salah' }
      ];
    }
    
    const optByLabel = benarSalahOptions.find(o => 
      String(o.label_opsi).trim().toLowerCase() === sAnsLower
    );
    if (optByLabel && String(optByLabel.teks_opsi).trim().toLowerCase() === cAnsLower) {
      return true;
    }
    
    const optByCorrectLabel = benarSalahOptions.find(o => 
      String(o.label_opsi).trim().toLowerCase() === cAnsLower
    );
    if (optByCorrectLabel && String(optByCorrectLabel.teks_opsi).trim().toLowerCase() === sAnsLower) {
      return true;
    }
    
    return false;
  }

  return false;
}

regrade();
