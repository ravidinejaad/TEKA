-- Add violation flag to quiz_attempts table
ALTER TABLE quiz_attempts 
ADD COLUMN pelanggaran BOOLEAN DEFAULT FALSE COMMENT 'TRUE jika attempt ini ditandai sebagai pelanggaran (cheating)';
