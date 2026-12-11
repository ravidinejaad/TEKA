USE teka_db;

-- Pastikan class dan membership ada
INSERT IGNORE INTO classes (id_pengajar, nama_kelas, kode_kelas, deskripsi) 
VALUES (2, 'Kelas IPA 1', 'IPA001', 'Kelas IPA batch pertama');

-- Get class ID
SET @class_id = (SELECT id_kelas FROM classes WHERE kode_kelas = 'IPA001' LIMIT 1);

-- Pastikan user 3 (Andi Wijaya) join ke class
INSERT IGNORE INTO class_members (id_kelas, id_user) VALUES (@class_id, 3);

-- Buat QUIZ TERBUKA (published, belum berakhir)
INSERT INTO quizzes (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan)
VALUES (
  @class_id,
  'Quiz Pengetahuan Umum',
  'Kuis tentang pengetahuan dasar Indonesia',
  30,
  NOW(),
  DATE_ADD(NOW(), INTERVAL 2 HOUR),
  'published',
  1,
  1,
  1
);

SET @quiz_id = LAST_INSERT_ID();

-- Tambah soal ke quiz
INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES
(@quiz_id, 1, 1.0, 1),
(@quiz_id, 2, 1.0, 2),
(@quiz_id, 3, 1.0, 3);

-- Lihat hasilnya
SELECT 'Quiz berhasil dibuat:' as status;
SELECT id_kuis, judul, status, waktu_selesai FROM quizzes WHERE id_kuis = @quiz_id;
SELECT 'User yang bisa akses:' as info;
SELECT u.id_user, u.nama, u.email FROM users u 
JOIN class_members cm ON u.id_user = cm.id_user 
WHERE cm.id_kelas = @class_id;
