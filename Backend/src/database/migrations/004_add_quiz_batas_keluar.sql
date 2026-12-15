-- Add configurable exit/tab-switch allowance (NULL = unlimited/free, >=0 = max exits allowed before exceeding sets score 0)
ALTER TABLE quizzes
ADD COLUMN batas_keluar INT NULL DEFAULT 3 AFTER acak_opsi;

-- Track actual exit count per student attempt
ALTER TABLE quiz_attempts
ADD COLUMN jumlah_keluar INT NOT NULL DEFAULT 0 AFTER pelanggaran;
