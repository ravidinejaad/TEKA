-- QUICK FIX: Insert student ke class
-- Copy paste ke phpMyAdmin dan run

-- Step 1: Lihat data yang ada
SELECT 'STUDENTS:' as info;
SELECT id_user, nama, email FROM users WHERE role = 'student';

SELECT 'TEACHERS:' as info;
SELECT id_user, nama, email FROM users WHERE role = 'teacher';

SELECT 'CLASSES:' as info;
SELECT id_kelas, nama_kelas, kode_kelas, id_pengajar FROM classes;

-- Step 2: Insert student ke class (otomatis ambil ID pertama)
INSERT INTO class_members (id_kelas, id_user, tanggal_gabung)
SELECT 
    (SELECT id_kelas FROM classes ORDER BY id_kelas LIMIT 1) as id_kelas,
    (SELECT id_user FROM users WHERE role = 'student' ORDER BY id_user LIMIT 1) as id_user,
    NOW() as tanggal_gabung
FROM dual
WHERE NOT EXISTS (
    SELECT 1 FROM class_members 
    WHERE id_kelas = (SELECT id_kelas FROM classes ORDER BY id_kelas LIMIT 1)
    AND id_user = (SELECT id_user FROM users WHERE role = 'student' ORDER BY id_user LIMIT 1)
);

-- Step 3: Verify - lihat hasil
SELECT 'HASIL:' as info;
SELECT 
    cm.id_anggota,
    c.nama_kelas,
    c.kode_kelas,
    u.nama as nama_siswa,
    u.email,
    cm.tanggal_gabung
FROM class_members cm
JOIN classes c ON cm.id_kelas = c.id_kelas
JOIN users u ON cm.id_user = u.id_user;

-- Step 4: Count per class
SELECT 'COUNT PER CLASS:' as info;
SELECT 
    c.id_kelas,
    c.nama_kelas,
    COUNT(cm.id_anggota) as jumlah_anggota
FROM classes c
LEFT JOIN class_members cm ON c.id_kelas = cm.id_kelas
GROUP BY c.id_kelas, c.nama_kelas;
