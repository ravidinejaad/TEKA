-- Migration: Add randomization options to quizzes table
-- Created: 2024

USE teka_db;

-- Add randomization columns to quizzes table
ALTER TABLE quizzes 
ADD COLUMN acak_soal BOOLEAN DEFAULT FALSE AFTER tampilkan_pembahasan,
ADD COLUMN acak_opsi BOOLEAN DEFAULT FALSE AFTER acak_soal;

-- Note: 
-- acak_soal: randomize question order for each student
-- acak_opsi: randomize option order for multiple choice questions
