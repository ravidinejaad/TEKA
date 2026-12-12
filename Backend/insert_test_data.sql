-- Insert test data untuk history pelajar

USE teka_db;

-- Pastikan ada user student (id_user = 3)
-- User email: user@teka.test, password: test123

-- Insert quiz attempts for student (id_user = 3)
-- Assuming we have quizzes with id 1, 2, 3

-- Quiz Attempt 1: Completed
INSERT INTO quiz_attempts (id_kuis, id_user, waktu_mulai, waktu_batas, waktu_kirim, skor, status)
VALUES (1, 3, '2024-12-10 10:00:00', '2024-12-10 10:30:00', '2024-12-10 10:25:00', 85.5, 'graded');

-- Quiz Attempt 2: Completed
INSERT INTO quiz_attempts (id_kuis, id_user, waktu_mulai, waktu_batas, waktu_kirim, skor, status)
VALUES (2, 3, '2024-12-11 14:00:00', '2024-12-11 14:30:00', '2024-12-11 14:28:00', 90.0, 'graded');

-- Quiz Attempt 3: Completed
INSERT INTO quiz_attempts (id_kuis, id_user, waktu_mulai, waktu_batas, waktu_kirim, skor, status)
VALUES (3, 3, '2024-12-12 09:00:00', '2024-12-12 09:30:00', '2024-12-12 09:20:00', 75.0, 'graded');

-- Get the inserted attempt IDs (assume they are 1, 2, 3 or check with SELECT)
-- SELECT * FROM quiz_attempts WHERE id_user = 3;

-- Insert answers for first attempt
-- Assuming questions 1, 2 are in first quiz
INSERT INTO quiz_answers (id_percobaan, id_soal, jawaban, is_benar, poin)
VALUES 
(1, 1, 'A', true, 10),
(1, 2, 'B', true, 10);

-- Insert answers for second attempt
INSERT INTO quiz_answers (id_percobaan, id_soal, jawaban, is_benar, poin)
VALUES 
(2, 1, 'A', true, 10),
(2, 2, 'B', true, 10),
(2, 3, 'Benar', true, 10);

-- Insert answers for third attempt
INSERT INTO quiz_answers (id_percobaan, id_soal, jawaban, is_benar, poin)
VALUES 
(3, 1, 'B', false, 0),
(3, 2, 'B', true, 10);

-- Verify data
SELECT 'Quiz Attempts:' as label;
SELECT id_percobaan, id_kuis, id_user, skor, status FROM quiz_attempts WHERE id_user = 3;

SELECT 'Quiz Answers:' as label;
SELECT id_jawaban, id_percobaan, id_soal, is_benar FROM quiz_answers WHERE id_percobaan IN (
  SELECT id_percobaan FROM quiz_attempts WHERE id_user = 3
);

-- Check average score calculation
SELECT 
  COUNT(DISTINCT id_percobaan) as total_attempts,
  ROUND(AVG(skor), 2) as average_score,
  MAX(skor) as highest_score,
  MIN(skor) as lowest_score
FROM quiz_attempts 
WHERE id_user = 3 AND status = 'graded';
