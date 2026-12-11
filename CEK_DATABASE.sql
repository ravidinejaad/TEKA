-- CEK DATABASE - Jalankan di phpMyAdmin
-- Copy paste semua query ini dan run

-- 1. CEK TABEL class_members
SELECT '=== ISI TABEL class_members ===' as info;
SELECT * FROM class_members;

-- 2. CEK USERS (siswa)
SELECT '=== DAFTAR SISWA ===' as info;
SELECT id_user, nama, email, role FROM users WHERE role = 'student';

-- 3. CEK CLASSES (kelas)
SELECT '=== DAFTAR KELAS ===' as info;
SELECT id_kelas, nama_kelas, kode_kelas, id_pengajar FROM classes;

-- 4. CEK JOIN antara class_members, users, classes
SELECT '=== DATA LENGKAP CLASS MEMBERS ===' as info;
SELECT 
    cm.id_anggota,
    cm.id_kelas,
    c.nama_kelas,
    cm.id_user,
    u.nama as nama_siswa,
    u.email,
    cm.tanggal_gabung
FROM class_members cm
LEFT JOIN classes c ON cm.id_kelas = c.id_kelas
LEFT JOIN users u ON cm.id_user = u.id_user;

-- 5. CEK COUNT per kelas (query yang sama dengan backend)
SELECT '=== COUNT SISWA PER KELAS ===' as info;
SELECT 
    c.id_kelas,
    c.nama_kelas,
    c.kode_kelas,
    (SELECT COUNT(*) FROM class_members WHERE id_kelas = c.id_kelas) as jumlah_anggota
FROM classes c;
