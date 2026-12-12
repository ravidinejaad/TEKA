-- Migration: Add support for Pilihan Ganda Berganda and Essai question types
-- Date: 2026-12-10
-- Description: Adds multiple answer support and essai question type

-- Step 1: Add new column to questions table (renamed to multiple_choice)
ALTER TABLE questions
ADD COLUMN `multiple_choice` BOOLEAN DEFAULT FALSE COMMENT 'Jika TRUE, pertanyaan bisa punya lebih dari 1 jawaban benar' AFTER `jenis_soal`;

-- Step 2: Update jenis_soal enum to include new types
ALTER TABLE questions
MODIFY COLUMN `jenis_soal` ENUM('pilihan_ganda', 'pilihan_ganda_multiple', 'essai', 'benar_salah', 'isian_singkat') NOT NULL;

-- Step 3: Update quiz_answers to add unique constraint on (id_percobaan, id_soal)
-- First, check if there are duplicates
SELECT id_percobaan, id_soal, COUNT(*) as count FROM quiz_answers 
GROUP BY id_percobaan, id_soal 
HAVING count > 1;

-- If duplicates exist, delete them (keeping the latest)
DELETE FROM quiz_answers 
WHERE id_jawaban NOT IN (
  SELECT MAX(id_jawaban) FROM (
    SELECT MAX(id_jawaban) FROM quiz_answers 
    GROUP BY id_percobaan, id_soal
  ) AS temp
);

-- Add unique constraint
ALTER TABLE quiz_answers
ADD UNIQUE KEY `unique_attempt_question` (`id_percobaan`, `id_soal`);

-- Step 4: Verify the changes
DESCRIBE questions;
DESCRIBE quiz_answers;
