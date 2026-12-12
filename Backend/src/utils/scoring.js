/**
 * Scoring utility untuk berbagai jenis soal
 * Support: Pilihan Ganda, Pilihan Ganda Berganda, Essai, Benar/Salah, Isian Singkat
 */

/**
 * Parse answer - bisa jadi single string atau JSON array
 */
export function parseAnswer(answer) {
  if (!answer) return [];
  
  if (typeof answer === 'string') {
    try {
      const parsed = JSON.parse(answer);
      return Array.isArray(parsed) ? parsed : [answer];
    } catch {
      return [answer];
    }
  }
  
  return Array.isArray(answer) ? answer : [answer];
}

/**
 * Normalize text untuk matching (case-insensitive, trim, remove extra spaces)
 */
function normalizeText(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s]/g, ''); // Remove special chars
}

/**
 * Check if answer is correct - support berbagai jenis soal
 */
export function checkAnswerCorrect(studentAnswer, correctAnswer, questionType = 'pilihan_ganda', allowPartial = false) {
  const studentAnswers = parseAnswer(studentAnswer);
  const correctAnswers = parseAnswer(correctAnswer);

  // Normalize semua jawaban
  const normalizedStudent = studentAnswers.map(a => normalizeText(String(a)));
  const normalizedCorrect = correctAnswers.map(a => normalizeText(String(a)));

  switch (questionType) {
    case 'pilihan_ganda':
      // Single choice - student harus pilih exactly 1 yang benar
      return (
        studentAnswers.length === 1 &&
        normalizedStudent[0] === normalizedCorrect[0]
      );

    case 'pilihan_ganda_multiple':
      // Multiple choice - student bisa pilih 1 atau lebih
      // Benar jika: semua pilihan student ada di jawaban benar
      if (studentAnswers.length === 0) return false;
      
      // Check if all student answers are in correct answers
      const allCorrect = normalizedStudent.every(ans => 
        normalizedCorrect.includes(ans)
      );
      
      // If allowPartial, cukup ada satu yang benar
      if (allowPartial) {
        return normalizedStudent.some(ans => normalizedCorrect.includes(ans));
      }
      
      // Otherwise harus semua pilihan student benar (bisa kurang, tapi tidak boleh salah)
      return allCorrect;

    case 'essai':
      // Essai - scoring bisa:
      // 1. Keyword matching (simple)
      // 2. Manual grading (teacher akan grade)
      // Untuk auto-scoring: check if student answer contains any keyword dari correct answer
      
      const keywords = normalizedCorrect[0].split(' ');
      const matchedKeywords = keywords.filter(keyword => 
        keyword.length > 3 && normalizedStudent.some(ans => ans.includes(keyword))
      );
      
      // Minimal 50% keywords harus match
      const matchPercentage = matchedKeywords.length / keywords.length;
      return matchPercentage >= 0.5;

    case 'benar_salah':
      // True/False - harus exact match
      return normalizedStudent[0] === normalizedCorrect[0];

    case 'isian_singkat':
      // Short answer - exact match atau keyword match
      return normalizedStudent[0] === normalizedCorrect[0];

    default:
      return false;
  }
}

/**
 * Calculate score untuk answer
 * @param {boolean} isCorrect - Apakah jawaban benar
 * @param {number} weight - Bobot soal (default 1.0)
 * @param {string} questionType - Jenis soal
 * @return {number} - Poin yang didapat
 */
export function calculatePoints(isCorrect, weight = 1.0, questionType = 'pilihan_ganda') {
  if (!isCorrect) return 0;
  
  // Base point per soal adalah weight-nya
  let basePoint = weight;
  
  // Essai bisa diberi nilai parsial oleh teacher
  // Jadi di sini baru 50% kalau auto-graded
  if (questionType === 'essai') {
    return basePoint * 0.5; // 50% poin untuk auto-graded essai
  }
  
  return basePoint;
}

/**
 * Grade all quiz attempts
 * @param {Array} questions - Array of question data with options
 * @param {Array} attempts - Array of student answers
 * @return {Array} - Graded attempts dengan score dan details
 */
export function gradeQuizAttempts(questions, attempts, options = {}) {
  const { allowPartialCredit = false, essayManualGrading = true } = options;

  return attempts.map(attempt => {
    let totalScore = 0;
    let totalWeight = 0;
    const questionResults = [];

    questions.forEach(question => {
      const studentAnswer = attempt.answers?.[question.id_soal] || null;
      const isCorrect = checkAnswerCorrect(
        studentAnswer,
        question.kunci_jawaban,
        question.jenis_soal,
        allowPartialCredit
      );

      const points = calculatePoints(isCorrect, question.bobot || 1.0, question.jenis_soal);
      
      totalScore += points;
      totalWeight += (question.bobot || 1.0);

      questionResults.push({
        id_soal: question.id_soal,
        studentAnswer,
        correctAnswer: question.kunci_jawaban,
        isCorrect,
        points,
        questionType: question.jenis_soal,
        needsManualGrading: essayManualGrading && question.jenis_soal === 'essai'
      });
    });

    // Calculate percentage
    const percentage = totalWeight > 0 ? (totalScore / totalWeight) * 100 : 0;

    return {
      id_percobaan: attempt.id_percobaan,
      totalScore: Math.round(totalScore * 100) / 100,
      percentage: Math.round(percentage),
      totalWeight,
      questionResults,
      needsManualReview: questionResults.some(r => r.needsManualGrading)
    };
  });
}

/**
 * Validate answer format sebelum save
 */
export function validateAnswer(answer, questionType) {
  if (!answer) return false;

  switch (questionType) {
    case 'pilihan_ganda':
      // Single choice - harus single letter
      return /^[A-Z]$/i.test(String(answer));

    case 'pilihan_ganda_multiple':
      // Multiple choice - bisa array atau JSON
      try {
        const parsed = parseAnswer(answer);
        return parsed.length > 0 && parsed.every(a => /^[A-Z]$/i.test(String(a)));
      } catch {
        return false;
      }

    case 'essai':
      // Essay - minimal 10 karakter
      return String(answer).trim().length >= 10;

    case 'benar_salah':
      // True/False
      return /^(benar|salah|true|false|b|s|t|f)$/i.test(String(answer));

    case 'isian_singkat':
      // Short answer - minimal 1 karakter
      return String(answer).trim().length > 0;

    default:
      return false;
  }
}

export default {
  parseAnswer,
  checkAnswerCorrect,
  calculatePoints,
  gradeQuizAttempts,
  validateAnswer,
  normalizeText: normalizeText
};
