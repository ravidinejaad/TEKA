-- ============================================
-- Migration: Seed Data untuk Open Quiz Testing
-- ============================================
USE teka_db;

-- Delete existing data (optional, untuk testing saja)
-- DELETE FROM quiz_questions;
-- DELETE FROM quizzes;
-- DELETE FROM quiz_answers;
-- DELETE FROM quiz_attempts;

-- Get teacher ID (sesuaikan dengan teacher yang ada)
SET @teacher_id = (SELECT id_user FROM users WHERE role = 'teacher' LIMIT 1);

-- Get class ID
SET @kelas_id = (SELECT id_kelas FROM classes LIMIT 1);

-- If class doesn't exist, create one
-- INSERT IGNORE INTO classes (id_pengajar, nama_kelas, kode_kelas, deskripsi) 
-- VALUES (@teacher_id, 'Kelas Umum', 'UMUM001', 'Kelas umum untuk testing');
-- SET @kelas_id = LAST_INSERT_ID();

-- Ensure students exist and are members of the class
SET @student_id_1 = (SELECT id_user FROM users WHERE role = 'student' LIMIT 1);
SET @student_id_2 = (SELECT id_user FROM users WHERE role = 'student' LIMIT 1 OFFSET 1);

-- Add students to class if not already members
INSERT IGNORE INTO class_members (id_kelas, id_user) VALUES
(@kelas_id, @student_id_1),
(@kelas_id, @student_id_2);

-- ============================================
-- Create OPEN QUIZZES (published, waktu belum selesai)
-- ============================================

-- Quiz 1: Aktif - akan berakhir dalam 2 jam
INSERT INTO quizzes (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan, memerlukan_kode, kode_akses, acak_soal, acak_opsi)
VALUES (
  @kelas_id,
  'Kuis Pengetahuan Umum - Aktif',
  'Kuis pengetahuan umum yang masih terbuka. Jawab semua pertanyaan dengan benar!',
  30,
  NOW(),
  DATE_ADD(NOW(), INTERVAL 2 HOUR),
  'published',
  FALSE,
  FALSE,
  FALSE,
  FALSE,
  NULL,
  FALSE,
  FALSE
);
SET @quiz_id_1 = LAST_INSERT_ID();

-- Quiz 2: Aktif dengan retry diizinkan - akan berakhir dalam 3 jam
INSERT INTO quizzes (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan, memerlukan_kode, kode_akses, acak_soal, acak_opsi)
VALUES (
  @kelas_id,
  'Kuis Sejarah - Bisa Retry',
  'Kuis sejarah yang dapat dikerjakan berkali-kali',
  45,
  NOW(),
  DATE_ADD(NOW(), INTERVAL 3 HOUR),
  'published',
  TRUE,
  TRUE,
  TRUE,
  FALSE,
  NULL,
  FALSE,
  FALSE
);
SET @quiz_id_2 = LAST_INSERT_ID();

-- Quiz 3: Aktif dengan access code - akan berakhir dalam 4 jam
INSERT INTO quizzes (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan, memerlukan_kode, kode_akses, acak_soal, acak_opsi)
VALUES (
  @kelas_id,
  'Kuis Rahasia - Gunakan Kode',
  'Kuis ini memerlukan kode akses untuk diakses',
  60,
  NOW(),
  DATE_ADD(NOW(), INTERVAL 4 HOUR),
  'published',
  FALSE,
  FALSE,
  FALSE,
  TRUE,
  'RAHASIA123',
  FALSE,
  FALSE
);
SET @quiz_id_3 = LAST_INSERT_ID();

-- ============================================
-- Get question IDs from existing questions
-- ============================================

SET @soal_id_1 = (SELECT id_soal FROM questions LIMIT 1);
SET @soal_id_2 = (SELECT id_soal FROM questions LIMIT 1 OFFSET 1);
SET @soal_id_3 = (SELECT id_soal FROM questions LIMIT 1 OFFSET 2);

-- ============================================
-- Add questions to quizzes
-- ============================================

-- Add questions to Quiz 1
INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES
(@quiz_id_1, @soal_id_1, 1.0, 1),
(@quiz_id_1, @soal_id_2, 1.0, 2),
(@quiz_id_1, @soal_id_3, 1.0, 3);

-- Add questions to Quiz 2
INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES
(@quiz_id_2, @soal_id_2, 1.0, 1),
(@quiz_id_2, @soal_id_3, 1.0, 2);

-- Add questions to Quiz 3
INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES
(@quiz_id_3, @soal_id_1, 1.0, 1);

-- ============================================
-- Create some quiz attempts (untuk test data lebih lengkap)
-- ============================================

-- Student 1 sudah mengerjakan Quiz 1
INSERT INTO quiz_attempts (id_kuis, id_user, waktu_mulai, waktu_batas, waktu_kirim, skor, status)
VALUES (
  @quiz_id_1,
  @student_id_1,
  DATE_SUB(NOW(), INTERVAL 20 MINUTE),
  DATE_SUB(NOW(), INTERVAL 10 MINUTE),
  DATE_SUB(NOW(), INTERVAL 10 MINUTE),
  85.00,
  'graded'
);
SET @attempt_id_1 = LAST_INSERT_ID();

-- Record answers for first attempt
INSERT INTO quiz_answers (id_percobaan, id_soal, jawaban, is_benar, poin) VALUES
(@attempt_id_1, @soal_id_1, 'Jakarta', TRUE, 1.0),
(@attempt_id_1, @soal_id_2, 'lebih dari 17.000', FALSE, 0.0),
(@attempt_id_1, @soal_id_3, 'Benar', TRUE, 1.0);

-- Student 2 masih ongoing di Quiz 2
INSERT INTO quiz_attempts (id_kuis, id_user, waktu_mulai, waktu_batas, waktu_kirim, skor, status)
VALUES (
  @quiz_id_2,
  @student_id_2,
  NOW(),
  DATE_ADD(NOW(), INTERVAL 45 MINUTE),
  NULL,
  NULL,
  'ongoing'
);
SET @attempt_id_2 = LAST_INSERT_ID();

-- Record partial answers
INSERT INTO quiz_answers (id_percobaan, id_soal, jawaban, is_benar, poin) VALUES
(@attempt_id_2, @soal_id_2, 'C', FALSE, 0.0);

-- ============================================
-- Verify Data
-- ============================================

SELECT 
  'Open Quizzes Created:' as info,
  COUNT(*) as total,
  GROUP_CONCAT(CONCAT(judul, ' (', 
    CASE 
      WHEN waktu_selesai > NOW() THEN 'Terbuka'
      ELSE 'Ditutup'
    END, ')')) as quiz_list
FROM quizzes 
WHERE status = 'published' AND waktu_selesai > NOW();

SELECT 
  'Quiz Attempts:' as info,
  COUNT(*) as total,
  status,
  GROUP_CONCAT(CONCAT('Student:', id_user, ' - ', status)) as attempts
FROM quiz_attempts
GROUP BY status;

SELECT 'Migration Complete' as message;
