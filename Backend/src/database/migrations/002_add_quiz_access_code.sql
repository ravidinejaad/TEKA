-- Migration: Add kode_akses to quizzes table
-- Created: 2024

USE teka_db;

-- Add kode_akses column to quizzes table
ALTER TABLE quizzes 
ADD COLUMN kode_akses VARCHAR(10) NULL AFTER status,
ADD COLUMN memerlukan_kode BOOLEAN DEFAULT FALSE AFTER kode_akses,
ADD INDEX idx_kode_akses (kode_akses);

-- Note: kode_akses is optional (NULL allowed)
-- memerlukan_kode flag determines if code is required to start quiz
