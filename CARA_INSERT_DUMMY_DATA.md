# 📊 CARA INSERT DUMMY DATA KE DATABASE

**File:** `Backend/scripts/seed_dummy_data.sql`  
**Tujuan:** Menambahkan data dummy untuk testing (users, kelas, kuis, soal)

---

## 🎯 DATA YANG AKAN DITAMBAHKAN

### **👥 USERS (7 Users)**

#### **Teachers (2):**
- **Pak Budi Santoso**
  - Email: `budi.teacher@teka.com`
  - Password: `password123`
  - Mengajar: Matematika 10A & 10B

- **Bu Ani Lestari**
  - Email: `ani.teacher@teka.com`
  - Password: `password123`
  - Mengajar: Bahasa Indonesia 10A

#### **Students (5):**
1. **Ahmad Zaki** - `ahmad@student.com`
2. **Siti Rahmawati** - `siti@student.com`
3. **Rudi Hermawan** - `rudi@student.com`
4. **Dewi Kusuma** - `dewi@student.com`
5. **Andi Wijaya** - `andi@student.com`

> **Password semua user:** `password123`

---

### **🎓 CLASSES (3 Kelas)**

| Kelas | Kode | Guru | Members | Quizzes |
|-------|------|------|---------|---------|
| **Matematika 10A** | MTK10A | Pak Budi | Ahmad, Siti | 3 kuis (2 published, 1 draft) |
| **Matematika 10B** | MTK10B | Pak Budi | Rudi, Dewi | 1 kuis (published) |
| **Bahasa Indonesia 10A** | BIND10 | Bu Ani | Ahmad, Siti, Andi | 1 kuis (published) |

---

### **📝 QUIZZES (5 Kuis Total)**

#### **Published (4 Kuis):**

1. **Ulangan Aljabar Dasar** (MTK 10A)
   - 4 soal pilihan ganda
   - Durasi: 30 menit
   - Tanpa kode akses

2. **Latihan Geometri** (MTK 10A)
   - 3 soal (mixed types)
   - Durasi: 45 menit
   - **Kode akses: `GEO123`**

3. **Ujian Tengah Semester Matematika** (MTK 10B)
   - 5 soal
   - Durasi: 60 menit
   - **Kode akses: `UTS10B`**
   - Acak soal & opsi: ON

4. **Kuis Tata Bahasa** (BIND 10A)
   - 2 soal
   - Durasi: 20 menit
   - Tanpa kode akses

#### **Draft (1 Kuis):**

5. **Latihan Trigonometri** (MTK 10A)
   - Status: Draft (tidak tampil untuk student)

---

### **❓ QUESTIONS (10 Soal)**

- **Matematika:** 8 soal (5 pilihan ganda, 1 esai, 2 benar/salah)
- **Bahasa Indonesia:** 2 soal (pilihan ganda)

---

## 🚀 CARA MENJALANKAN

### **Metode 1: MySQL Workbench (Recommended)**

1. Buka MySQL Workbench
2. Connect ke database `teka_db`
3. File → Open SQL Script
4. Pilih file: `Backend/scripts/seed_dummy_data.sql`
5. Klik tombol **Execute** (⚡ icon) atau tekan `Ctrl + Shift + Enter`
6. Tunggu hingga selesai (~2-3 detik)
7. Lihat output summary di bagian bawah

---

### **Metode 2: MySQL Command Line**

```bash
# 1. Masuk ke MySQL
mysql -u root -p

# 2. Gunakan database teka_db
USE teka_db;

# 3. Jalankan script
SOURCE D:/Kuliah/Matkul/Semester\ 3/Pemrograman\ Web/Code/Project\ Teka/TEKA/Backend/scripts/seed_dummy_data.sql;

# 4. Exit
exit;
```

> **Catatan:** Sesuaikan path file dengan lokasi project Anda.

---

### **Metode 3: Dari Terminal (PowerShell/CMD)**

```powershell
# Navigasi ke folder Backend
cd Backend/scripts

# Jalankan script
mysql -u root -p teka_db < seed_dummy_data.sql
```

Masukkan password MySQL ketika diminta.

---

## ✅ VERIFIKASI DATA BERHASIL MASUK

### **Cek di MySQL:**

```sql
-- Cek jumlah users
SELECT COUNT(*) as total_users FROM users;
-- Expected: 7+ users

-- Cek jumlah classes
SELECT COUNT(*) as total_classes FROM classes;
-- Expected: 3+ classes

-- Cek jumlah quizzes
SELECT COUNT(*) as total_quizzes FROM quizzes;
-- Expected: 5+ quizzes

-- Cek jumlah questions
SELECT COUNT(*) as total_questions FROM questions;
-- Expected: 10+ questions

-- Lihat semua kuis published
SELECT q.judul, c.nama_kelas, q.status 
FROM quizzes q 
JOIN classes c ON q.id_kelas = c.id_kelas 
WHERE q.status = 'published';
-- Expected: 4 rows
```

---

## 🧪 TESTING SETELAH INSERT

### **Test 1: Login sebagai Student Ahmad**

1. Buka frontend: `http://localhost:5173`
2. Login:
   - Email: `ahmad@student.com`
   - Password: `password123`
3. Periksa sidebar → Klik **"Jelajahi Kuis"**
4. **Expected:**
   - Total Kuis: **3** (dari 2 kelas: MTK 10A & BIND 10A)
   - Kelas Diikuti: **2**
   - Daftar kuis:
     - Ulangan Aljabar Dasar (MTK 10A)
     - Latihan Geometri (MTK 10A) - pakai kode GEO123
     - Kuis Tata Bahasa (BIND 10A)

---

### **Test 2: Login sebagai Student Rudi**

1. Login:
   - Email: `rudi@student.com`
   - Password: `password123`
2. Klik **"Jelajahi Kuis"**
3. **Expected:**
   - Total Kuis: **1** (hanya MTK 10B)
   - Kelas Diikuti: **1**
   - Daftar kuis:
     - Ujian Tengah Semester (MTK 10B) - pakai kode UTS10B

---

### **Test 3: Login sebagai Teacher Pak Budi**

1. Login:
   - Email: `budi.teacher@teka.com`
   - Password: `password123`
2. Klik **"Kelas Saya"**
3. **Expected:**
   - 2 kelas: Matematika 10A & 10B
4. Klik **"Kuis Saya"**
5. **Expected:**
   - 4 kuis (3 di MTK 10A, 1 di MTK 10B)
   - Bisa lihat draft quiz

---

## 🔐 ACCESS RULES (SETELAH UPDATE)

### ✅ **ALLOWED:**
- Student hanya bisa lihat kuis dari **kelas yang diikuti**
- Student hanya bisa lihat kuis **status published**
- Student yang bukan member kelas **TIDAK BISA** akses kuis kelas lain

### ❌ **BLOCKED:**
- Ahmad **TIDAK BISA** akses "Ujian Tengah Semester" (MTK 10B) karena bukan member
- Rudi **TIDAK BISA** akses "Kuis Tata Bahasa" (BIND 10A) karena bukan member
- Student **TIDAK BISA** lihat "Latihan Trigonometri" (Draft)

---

## 📊 ENROLLMENT MATRIX

| Student | MTK 10A | MTK 10B | BIND 10A |
|---------|---------|---------|----------|
| Ahmad   | ✅      | ❌      | ✅       |
| Siti    | ✅      | ❌      | ✅       |
| Rudi    | ❌      | ✅      | ❌       |
| Dewi    | ❌      | ✅      | ❌       |
| Andi    | ❌      | ❌      | ✅       |

---

## 🎯 TESTING CHECKLIST

Setelah insert data dummy:

- [ ] Backend berjalan tanpa error
- [ ] Frontend berjalan tanpa error
- [ ] Login Ahmad berhasil
- [ ] Ahmad melihat 3 kuis di "Jelajahi Kuis"
- [ ] Ahmad bisa buka "Ulangan Aljabar Dasar"
- [ ] Ahmad bisa buka "Kuis Tata Bahasa"
- [ ] Ahmad **TIDAK melihat** "Ujian Tengah Semester" (bukan member MTK 10B)
- [ ] Login Rudi berhasil
- [ ] Rudi melihat 1 kuis (Ujian Tengah Semester)
- [ ] Rudi **TIDAK melihat** kuis dari MTK 10A atau BIND 10A
- [ ] Login Pak Budi berhasil
- [ ] Pak Budi melihat semua kuis yang dia buat (termasuk draft)

---

## 🔧 TROUBLESHOOTING

### **Problem 1: Error "Duplicate entry"**
**Solution:**
```sql
-- Hapus data lama terlebih dahulu
DELETE FROM quiz_questions;
DELETE FROM quizzes;
DELETE FROM class_members;
DELETE FROM classes;
DELETE FROM question_options;
DELETE FROM questions;
DELETE FROM users WHERE email LIKE '%@teka.com' OR email LIKE '%@student.com';

-- Lalu jalankan script lagi
```

---

### **Problem 2: Password tidak bisa login**
**Cause:** Hash password di SQL tidak match dengan bcrypt

**Solution:**
Gunakan API register atau update manual:
```javascript
// Di Backend, buat script untuk hash password
import bcrypt from 'bcrypt';
const hash = await bcrypt.hash('password123', 10);
console.log(hash);
```

Atau gunakan hash ini (password: `password123`):
```
$2b$10$rZ5F8xQH.qX5Jf8V6HhqC.5kDnZK9V0XE9kP8vQC8LkJZqWqN1K5K
```

---

### **Problem 3: Student bisa lihat kuis kelas lain**
**Cause:** Belum update backend logic

**Check:**
1. `Backend/src/controllers/quizController.js` - method `getQuizDetail`
2. Pastikan ada check membership:
   ```javascript
   const isMember = await queryOne(
     'SELECT id_anggota FROM class_members WHERE id_kelas = ? AND id_user = ?',
     [quiz.id_kelas, userId]
   );
   
   if (!isMember) {
     return res.status(403).json({ message: 'Anda bukan anggota kelas ini' });
   }
   ```

---

## 📝 NOTES

1. **Password semua user:** `password123` (untuk testing saja)
2. **Kode akses kuis:**
   - `GEO123` → Latihan Geometri (MTK 10A)
   - `UTS10B` → Ujian Tengah Semester (MTK 10B)
3. **Waktu kuis:** Semua kuis valid dari `2024-01-01` sampai `2024-12-31`
4. **Data ini hanya untuk development/testing**, jangan gunakan di production!

---

## 🎉 SETELAH BERHASIL

Anda siap untuk:
- ✅ Test flow complete: Login → Browse Kuis → Start Quiz → Submit → See Result
- ✅ Test access control: Student hanya lihat kuis kelasnya
- ✅ Test quiz dengan kode akses
- ✅ Demo aplikasi ke klien/dosen

---

**Happy Testing!** 🚀

---

**Dibuat oleh:** Kiro AI Assistant  
**Revisi:** 4 - Dummy Data & Access Control  
**Last Update:** Desember 2024
