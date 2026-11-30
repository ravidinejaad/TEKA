# 📋 Dokumentasi Migrasi Database TEKA

## ✅ Status Migrasi
**Database telah berhasil dimigrasikan ke XAMPP MySQL!**

---

## 📊 Informasi Database

- **Nama Database:** `teka_db`
- **Host:** `localhost`
- **Port:** `3306`
- **User:** `root`
- **Password:** *(kosong)*

---

## 🗂️ Tabel yang Dibuat (11 tabel)

1. **users** - Tabel pengguna (admin, teacher, student)
2. **categories** - Kategori kuis
3. **classes** - Kelas pembelajaran
4. **class_members** - Anggota kelas
5. **questions** - Bank soal
6. **question_options** - Opsi jawaban untuk soal pilihan ganda
7. **quizzes** - Kuis yang dibuat
8. **quiz_questions** - Relasi antara kuis dan soal
9. **quiz_attempts** - Percobaan mengerjakan kuis
10. **quiz_answers** - Jawaban siswa
11. **notifications** - Notifikasi sistem

---

## 👤 Akun Default untuk Testing

### Admin
- **Email:** admin@teka.test
- **Password:** Password123
- **Role:** admin

### Teacher (Pengajar)
- **Email:** teacher@teka.test
- **Password:** Password123
- **Role:** teacher

### Student (Siswa)
- **Email:** user@teka.test
- **Password:** Password123
- **Role:** student

---

## 🚀 Cara Menjalankan Backend

### 1. Pastikan XAMPP MySQL sudah berjalan
Buka XAMPP Control Panel dan start service **MySQL**

### 2. Install dependencies (jika belum)
```bash
npm install
```

### 3. Jalankan server development
```bash
npm run dev
```

Server akan berjalan di: `http://localhost:5000`

---

## 🔄 Cara Migrasi Ulang (Reset Database)

Jika ingin menghapus dan membuat ulang database:

```bash
npm run migrate
```

Script ini akan:
1. Membuat database `teka_db` (jika belum ada)
2. Membuat semua tabel sesuai schema
3. Mengisi data awal (seed data)

---

## 🛠️ Troubleshooting

### Error: Cannot connect to MySQL
- ✅ Pastikan XAMPP MySQL sudah berjalan
- ✅ Cek konfigurasi di file `.env`
- ✅ Pastikan port 3306 tidak digunakan aplikasi lain

### Error: Database access denied
- ✅ Cek username dan password di `.env`
- ✅ Default XAMPP: user=`root`, password=*(kosong)*

### Ingin mengubah konfigurasi database
Edit file `.env` di folder Backend:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=teka_db
DB_PORT=3306
```

---

## 📝 File Penting

- `Backend/.env` - Konfigurasi environment
- `Backend/src/database/schema.sql` - Schema database
- `Backend/scripts/migrateDatabase.js` - Script migrasi
- `Backend/src/database/connection.js` - Koneksi database

---

## 🎓 Data Seed yang Tersedia

- **7 User** (1 admin, 1 teacher, 5 students)
- **5 Kategori** (Pengetahuan Umum, Sains & Teknologi, Sejarah, Matematika, Bahasa Inggris)
- **3 Soal Contoh** (berbagai jenis soal)

---

**Selamat! Database TEKA siap digunakan! 🚀**
