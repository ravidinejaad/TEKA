-- Insert test student to class
-- Run this in phpMyAdmin

-- Check existing users (students)
SELECT id_user, nama, email, role FROM users WHERE role = 'student' LIMIT 5;

-- Check existing classes
SELECT id_kelas, nama_kelas, kode_kelas, id_pengajar FROM classes LIMIT 5;

-- Insert student to class (adjust IDs based on your data)
-- Replace @student_id and @class_id with actual IDs from above queries
SET @student_id = (SELECT id_user FROM users WHERE role = 'student' LIMIT 1);
SET @class_id = (SELECT id_kelas FROM classes LIMIT 1);

INSERT INTO class_members (id_kelas, id_user, tanggal_gabung)
VALUES (@class_id, @student_id, NOW())
ON DUPLICATE KEY UPDATE tanggal_gabung = NOW();

-- Verify insertion
SELECT 
    cm.id_anggota,
    cm.id_kelas,
    c.nama_kelas,
    cm.id_user,
    u.nama as nama_siswa,
    u.email,
    cm.tanggal_gabung
FROM class_members cm
JOIN classes c ON cm.id_kelas = c.id_kelas
JOIN users u ON cm.id_user = u.id_user;

-- Count members per class
SELECT 
    c.id_kelas,
    c.nama_kelas,
    COUNT(cm.id_anggota) as jumlah_anggota
FROM classes c
LEFT JOIN class_members cm ON c.id_kelas = cm.id_kelas
GROUP BY c.id_kelas, c.nama_kelas;
