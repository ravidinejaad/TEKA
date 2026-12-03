-- =====================================================
-- TEKA - DUMMY DATA SEEDER
-- =====================================================
-- Script ini menambahkan data dummy untuk testing
-- Jalankan setelah database sudah ter-create
-- =====================================================

USE teka_db;

-- =====================================================
-- 1. INSERT USERS (Teacher & Student)
-- =====================================================

-- Teacher 1: Pak Budi (Matematika)
INSERT INTO users (nama, email, password, role) VALUES 
('Budi Santoso', 'budi.teacher@teka.com', '$2b$10$rZ5F8xQH.qX5Jf8V6HhqC.5kDnZK9V0XE9kP8vQC8LkJZqWqN1K5K', 'teacher');
SET @teacher1_id = LAST_INSERT_ID();

-- Teacher 2: Bu Ani (Bahasa Indonesia)
INSERT INTO users (nama, email, password, role) VALUES 
('Ani Lestari', 'ani.teacher@teka.com', '$2b$10$rZ5F8xQH.qX5Jf8V6HhqC.5kDnZK9V0XE9kP8vQC8LkJZqWqN1K5K', 'teacher');
SET @teacher2_id = LAST_INSERT_ID();

-- Student 1: Ahmad
INSERT INTO users (nama, email, password, role) VALUES 
('Ahmad Zaki', 'ahmad@student.com', '$2b$10$rZ5F8xQH.qX5Jf8V6HhqC.5kDnZK9V0XE9kP8vQC8LkJZqWqN1K5K', 'student');
SET @student1_id = LAST_INSERT_ID();

-- Student 2: Siti
INSERT INTO users (nama, email, password, role) VALUES 
('Siti Rahmawati', 'siti@student.com', '$2b$10$rZ5F8xQH.qX5Jf8V6HhqC.5kDnZK9V0XE9kP8vQC8LkJZqWqN1K5K', 'student');
SET @student2_id = LAST_INSERT_ID();

-- Student 3: Rudi
INSERT INTO users (nama, email, password, role) VALUES 
('Rudi Hermawan', 'rudi@student.com', '$2b$10$rZ5F8xQH.qX5Jf8V6HhqC.5kDnZK9V0XE9kP8vQC8LkJZqWqN1K5K', 'student');
SET @student3_id = LAST_INSERT_ID();

-- Student 4: Dewi
INSERT INTO users (nama, email, password, role) VALUES 
('Dewi Kusuma', 'dewi@student.com', '$2b$10$rZ5F8xQH.qX5Jf8V6HhqC.5kDnZK9V0XE9kP8vQC8LkJZqWqN1K5K', 'student');
SET @student4_id = LAST_INSERT_ID();

-- Student 5: Andi
INSERT INTO users (nama, email, password, role) VALUES 
('Andi Wijaya', 'andi@student.com', '$2b$10$rZ5F8xQH.qX5Jf8V6HhqC.5kDnZK9V0XE9kP8vQC8LkJZqWqN1K5K', 'student');
SET @student5_id = LAST_INSERT_ID();

-- =====================================================
-- 2. INSERT CATEGORIES
-- =====================================================

INSERT INTO question_categories (nama_kategori, deskripsi) VALUES 
('Matematika', 'Soal-soal matematika'),
('Bahasa Indonesia', 'Soal-soal bahasa Indonesia'),
('IPA', 'Soal-soal Ilmu Pengetahuan Alam'),
('IPS', 'Soal-soal Ilmu Pengetahuan Sosial'),
('Bahasa Inggris', 'Soal-soal bahasa Inggris');

-- =====================================================
-- 3. INSERT CLASSES
-- =====================================================

-- Class 1: Matematika Kelas 10A (Teacher: Pak Budi)
INSERT INTO classes (id_pengajar, nama_kelas, kode_kelas, deskripsi, id_kategori) VALUES 
(@teacher1_id, 'Matematika Kelas 10A', 'MTK10A', 'Kelas matematika untuk siswa kelas 10A', 1);
SET @class1_id = LAST_INSERT_ID();

-- Class 2: Matematika Kelas 10B (Teacher: Pak Budi)
INSERT INTO classes (id_pengajar, nama_kelas, kode_kelas, deskripsi, id_kategori) VALUES 
(@teacher1_id, 'Matematika Kelas 10B', 'MTK10B', 'Kelas matematika untuk siswa kelas 10B', 1);
SET @class2_id = LAST_INSERT_ID();

-- Class 3: Bahasa Indonesia Kelas 10A (Teacher: Bu Ani)
INSERT INTO classes (id_pengajar, nama_kelas, kode_kelas, deskripsi, id_kategori) VALUES 
(@teacher2_id, 'Bahasa Indonesia 10A', 'BIND10', 'Kelas bahasa Indonesia untuk siswa kelas 10A', 2);
SET @class3_id = LAST_INSERT_ID();

-- =====================================================
-- 4. INSERT CLASS MEMBERS (Student Enrollment)
-- =====================================================

-- Ahmad & Siti → Matematika 10A
INSERT INTO class_members (id_kelas, id_user) VALUES 
(@class1_id, @student1_id),
(@class1_id, @student2_id);

-- Rudi & Dewi → Matematika 10B
INSERT INTO class_members (id_kelas, id_user) VALUES 
(@class2_id, @student3_id),
(@class2_id, @student4_id);

-- Ahmad, Siti, Andi → Bahasa Indonesia 10A
INSERT INTO class_members (id_kelas, id_user) VALUES 
(@class3_id, @student1_id),
(@class3_id, @student2_id),
(@class3_id, @student5_id);

-- =====================================================
-- 5. INSERT QUESTIONS (Bank Soal)
-- =====================================================

-- ========== MATEMATIKA - Pilihan Ganda ==========

-- Q1: Aljabar Dasar
INSERT INTO questions (id_pembuat, id_kategori, pertanyaan, jenis_soal, kunci_jawaban, pembahasan) VALUES 
(@teacher1_id, 1, 'Jika 2x + 5 = 15, maka nilai x adalah...', 'pilihan_ganda', 'A', 'Langkah penyelesaian: 2x + 5 = 15 → 2x = 10 → x = 5');
SET @q1_id = LAST_INSERT_ID();

INSERT INTO question_options (id_soal, label_opsi, teks_opsi, urutan) VALUES 
(@q1_id, 'A', '5', 1),
(@q1_id, 'B', '10', 2),
(@q1_id, 'C', '15', 3),
(@q1_id, 'D', '20', 4);

-- Q2: Geometri
INSERT INTO questions (id_pembuat, id_kategori, pertanyaan, jenis_soal, kunci_jawaban, pembahasan) VALUES 
(@teacher1_id, 1, 'Luas persegi dengan sisi 8 cm adalah...', 'pilihan_ganda', 'C', 'Rumus luas persegi: sisi × sisi = 8 × 8 = 64 cm²');
SET @q2_id = LAST_INSERT_ID();

INSERT INTO question_options (id_soal, label_opsi, teks_opsi, urutan) VALUES 
(@q2_id, 'A', '32 cm²', 1),
(@q2_id, 'B', '48 cm²', 2),
(@q2_id, 'C', '64 cm²', 3),
(@q2_id, 'D', '80 cm²', 4);

-- Q3: Trigonometri Dasar
INSERT INTO questions (id_pembuat, id_kategori, pertanyaan, jenis_soal, kunci_jawaban, pembahasan) VALUES 
(@teacher1_id, 1, 'Nilai sin 30° adalah...', 'pilihan_ganda', 'B', 'Nilai sin 30° = 1/2 atau 0.5 adalah nilai trigonometri dasar yang harus dihafal');
SET @q3_id = LAST_INSERT_ID();

INSERT INTO question_options (id_soal, label_opsi, teks_opsi, urutan) VALUES 
(@q3_id, 'A', '1', 1),
(@q3_id, 'B', '1/2', 2),
(@q3_id, 'C', '1/3', 3),
(@q3_id, 'D', '0', 4);

-- Q4: Statistika
INSERT INTO questions (id_pembuat, id_kategori, pertanyaan, jenis_soal, kunci_jawaban, pembahasan) VALUES 
(@teacher1_id, 1, 'Rata-rata dari 5, 10, 15, 20, 25 adalah...', 'pilihan_ganda', 'B', 'Rata-rata = (5+10+15+20+25)/5 = 75/5 = 15');
SET @q4_id = LAST_INSERT_ID();

INSERT INTO question_options (id_soal, label_opsi, teks_opsi, urutan) VALUES 
(@q4_id, 'A', '10', 1),
(@q4_id, 'B', '15', 2),
(@q4_id, 'C', '20', 3),
(@q4_id, 'D', '25', 4);

-- Q5: Pecahan
INSERT INTO questions (id_pembuat, id_kategori, pertanyaan, jenis_soal, kunci_jawaban, pembahasan) VALUES 
(@teacher1_id, 1, 'Hasil dari 3/4 + 1/2 adalah...', 'pilihan_ganda', 'C', '3/4 + 1/2 = 3/4 + 2/4 = 5/4');
SET @q5_id = LAST_INSERT_ID();

INSERT INTO question_options (id_soal, label_opsi, teks_opsi, urutan) VALUES 
(@q5_id, 'A', '4/6', 1),
(@q5_id, 'B', '1', 2),
(@q5_id, 'C', '5/4', 3),
(@q5_id, 'D', '7/8', 4);

-- ========== MATEMATIKA - Esai ==========

-- Q6: Esai Pembuktian
INSERT INTO questions (id_pembuat, id_kategori, pertanyaan, jenis_soal, kunci_jawaban, pembahasan) VALUES 
(@teacher1_id, 1, 'Buktikan bahwa jumlah dua bilangan ganjil selalu menghasilkan bilangan genap!', 'esai', 'Misal dua bilangan ganjil a = 2m+1 dan b = 2n+1. Maka a + b = (2m+1) + (2n+1) = 2m + 2n + 2 = 2(m+n+1) yang merupakan bilangan genap.', 'Gunakan representasi aljabar untuk bilangan ganjil');

-- ========== MATEMATIKA - Benar/Salah ==========

-- Q7: True/False Pythagoras
INSERT INTO questions (id_pembuat, id_kategori, pertanyaan, jenis_soal, kunci_jawaban, pembahasan) VALUES 
(@teacher1_id, 1, 'Teorema Pythagoras menyatakan bahwa untuk segitiga siku-siku: a² + b² = c²', 'benar_salah', 'benar', 'Pythagoras: kuadrat sisi miring = jumlah kuadrat dua sisi lainnya');

-- Q8: True/False Perkalian
INSERT INTO questions (id_pembuat, id_kategori, pertanyaan, jenis_soal, kunci_jawaban, pembahasan) VALUES 
(@teacher1_id, 1, 'Hasil dari 7 × 8 adalah 54', 'benar_salah', 'salah', '7 × 8 = 56, bukan 54');

-- ========== BAHASA INDONESIA - Pilihan Ganda ==========

-- Q9: Tata Bahasa
INSERT INTO questions (id_pembuat, id_kategori, pertanyaan, jenis_soal, kunci_jawaban, pembahasan) VALUES 
(@teacher2_id, 2, 'Kata "mempelajari" termasuk jenis kata...', 'pilihan_ganda', 'B', 'Kata dengan imbuhan me- dan -i adalah kata kerja');
SET @q9_id = LAST_INSERT_ID();

INSERT INTO question_options (id_soal, label_opsi, teks_opsi, urutan) VALUES 
(@q9_id, 'A', 'Kata benda', 1),
(@q9_id, 'B', 'Kata kerja', 2),
(@q9_id, 'C', 'Kata sifat', 3),
(@q9_id, 'D', 'Kata keterangan', 4);

-- Q10: Sinonim
INSERT INTO questions (id_pembuat, id_kategori, pertanyaan, jenis_soal, kunci_jawaban, pembahasan) VALUES 
(@teacher2_id, 2, 'Sinonim dari kata "cerdas" adalah...', 'pilihan_ganda', 'C', 'Cerdas = pintar = pandai = bijak');
SET @q10_id = LAST_INSERT_ID();

INSERT INTO question_options (id_soal, label_opsi, teks_opsi, urutan) VALUES 
(@q10_id, 'A', 'Bodoh', 1),
(@q10_id, 'B', 'Rajin', 2),
(@q10_id, 'C', 'Pandai', 3),
(@q10_id, 'D', 'Malas', 4);

-- =====================================================
-- 6. INSERT QUIZZES
-- =====================================================

-- ========== QUIZ 1: Ulangan Aljabar (MTK 10A) ==========
INSERT INTO quizzes (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan, memerlukan_kode, kode_akses, acak_soal, acak_opsi) VALUES 
(@class1_id, 'Ulangan Aljabar Dasar', 'Kuis tentang persamaan aljabar sederhana', 30, '2024-01-01 08:00:00', '2024-12-31 23:59:00', 'published', 1, 1, 1, 0, NULL, 0, 0);
SET @quiz1_id = LAST_INSERT_ID();

-- Add questions to Quiz 1
INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES 
(@quiz1_id, @q1_id, 25.0, 1),
(@quiz1_id, @q2_id, 25.0, 2),
(@quiz1_id, @q3_id, 25.0, 3),
(@quiz1_id, @q4_id, 25.0, 4);

-- ========== QUIZ 2: Latihan Geometri (MTK 10A) ==========
INSERT INTO quizzes (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan, memerlukan_kode, kode_akses, acak_soal, acak_opsi) VALUES 
(@class1_id, 'Latihan Geometri', 'Soal-soal tentang bangun datar dan ruang', 45, '2024-01-01 08:00:00', '2024-12-31 23:59:00', 'published', 1, 1, 1, 1, 'GEO123', 0, 0);
SET @quiz2_id = LAST_INSERT_ID();

-- Add questions to Quiz 2
INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES 
(@quiz2_id, @q2_id, 30.0, 1),
(@quiz2_id, @q5_id, 35.0, 2),
(@quiz2_id, @q7_id, 35.0, 3);

-- ========== QUIZ 3: Ujian Matematika (MTK 10B) ==========
INSERT INTO quizzes (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan, memerlukan_kode, kode_akses, acak_soal, acak_opsi) VALUES 
(@class2_id, 'Ujian Tengah Semester Matematika', 'Ujian komprehensif matematika kelas 10B', 60, '2024-01-01 08:00:00', '2024-12-31 23:59:00', 'published', 0, 0, 0, 1, 'UTS10B', 1, 1);
SET @quiz3_id = LAST_INSERT_ID();

-- Add questions to Quiz 3
INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES 
(@quiz3_id, @q1_id, 20.0, 1),
(@quiz3_id, @q2_id, 20.0, 2),
(@quiz3_id, @q3_id, 20.0, 3),
(@quiz3_id, @q4_id, 20.0, 4),
(@quiz3_id, @q5_id, 20.0, 5);

-- ========== QUIZ 4: Kuis Bahasa Indonesia (BIND 10A) ==========
INSERT INTO quizzes (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan, memerlukan_kode, kode_akses, acak_soal, acak_opsi) VALUES 
(@class3_id, 'Kuis Tata Bahasa', 'Latihan tata bahasa dan sinonim', 20, '2024-01-01 08:00:00', '2024-12-31 23:59:00', 'published', 1, 1, 1, 0, NULL, 0, 0);
SET @quiz4_id = LAST_INSERT_ID();

-- Add questions to Quiz 4
INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES 
(@quiz4_id, @q9_id, 50.0, 1),
(@quiz4_id, @q10_id, 50.0, 2);

-- ========== QUIZ 5: Draft Quiz (MTK 10A) ==========
INSERT INTO quizzes (id_kelas, judul, deskripsi, durasi_menit, waktu_mulai, waktu_selesai, status, bisa_coba_ulang, tampilkan_jawaban, tampilkan_pembahasan, memerlukan_kode, kode_akses, acak_soal, acak_opsi) VALUES 
(@class1_id, 'Latihan Trigonometri (Draft)', 'Kuis ini masih dalam tahap persiapan', 40, '2024-01-01 08:00:00', '2024-12-31 23:59:00', 'draft', 1, 1, 1, 0, NULL, 0, 0);
SET @quiz5_id = LAST_INSERT_ID();

-- Add questions to Quiz 5
INSERT INTO quiz_questions (id_kuis, id_soal, bobot, urutan) VALUES 
(@quiz5_id, @q3_id, 50.0, 1),
(@quiz5_id, @q8_id, 50.0, 2);

-- =====================================================
-- 7. SUMMARY
-- =====================================================

SELECT '=====================================' AS '';
SELECT 'DATA DUMMY BERHASIL DITAMBAHKAN!' AS 'STATUS';
SELECT '=====================================' AS '';

SELECT 'USERS:' AS '';
SELECT '- Teacher: Budi Santoso (budi.teacher@teka.com)' AS '';
SELECT '- Teacher: Ani Lestari (ani.teacher@teka.com)' AS '';
SELECT '- Student: Ahmad Zaki (ahmad@student.com)' AS '';
SELECT '- Student: Siti Rahmawati (siti@student.com)' AS '';
SELECT '- Student: Rudi Hermawan (rudi@student.com)' AS '';
SELECT '- Student: Dewi Kusuma (dewi@student.com)' AS '';
SELECT '- Student: Andi Wijaya (andi@student.com)' AS '';
SELECT '- Password semua user: password123' AS '';

SELECT '' AS '';
SELECT 'CLASSES:' AS '';
SELECT '- Matematika Kelas 10A (MTK10A) - Pak Budi' AS '';
SELECT '  → Members: Ahmad, Siti' AS '';
SELECT '  → Quizzes: 3 (2 published, 1 draft)' AS '';
SELECT '' AS '';
SELECT '- Matematika Kelas 10B (MTK10B) - Pak Budi' AS '';
SELECT '  → Members: Rudi, Dewi' AS '';
SELECT '  → Quizzes: 1 (published)' AS '';
SELECT '' AS '';
SELECT '- Bahasa Indonesia 10A (BIND10) - Bu Ani' AS '';
SELECT '  → Members: Ahmad, Siti, Andi' AS '';
SELECT '  → Quizzes: 1 (published)' AS '';

SELECT '' AS '';
SELECT 'QUIZZES PUBLISHED:' AS '';
SELECT '1. Ulangan Aljabar Dasar (MTK 10A) - 4 soal, 30 menit' AS '';
SELECT '2. Latihan Geometri (MTK 10A) - 3 soal, 45 menit, kode: GEO123' AS '';
SELECT '3. Ujian Tengah Semester (MTK 10B) - 5 soal, 60 menit, kode: UTS10B' AS '';
SELECT '4. Kuis Tata Bahasa (BIND 10A) - 2 soal, 20 menit' AS '';

SELECT '' AS '';
SELECT 'CARA LOGIN:' AS '';
SELECT 'Email: ahmad@student.com | Password: password123' AS '';
SELECT 'Email: budi.teacher@teka.com | Password: password123' AS '';

SELECT '=====================================' AS '';
