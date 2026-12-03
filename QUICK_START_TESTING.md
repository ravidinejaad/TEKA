# ⚡ QUICK START - Testing dengan Dummy Data

## 🎯 LANGKAH CEPAT (5 Menit)

### **1. Insert Dummy Data (1 menit)**

**MySQL Workbench:**
```
1. Buka MySQL Workbench
2. File → Open SQL Script
3. Pilih: Backend/scripts/seed_dummy_data.sql
4. Execute (Ctrl + Shift + Enter)
5. Lihat summary di output
```

**Command Line:**
```bash
mysql -u root -p teka_db < Backend/scripts/seed_dummy_data.sql
```

---

### **2. Start Backend (1 menit)**

```bash
cd Backend
npm run dev
```

**Expected:**
```
✓ Server running on http://localhost:5000
✓ Database connected
```

---

### **3. Start Frontend (1 menit)**

```bash
cd Frontend
npm run dev
```

**Expected:**
```
✓ Running on http://localhost:5173
```

---

### **4. Login & Test (2 menit)**

#### **Test 1: Login Ahmad**
```
URL: http://localhost:5173/login
Email: ahmad@student.com
Password: password123
```

**Verifikasi:**
- ✅ Login berhasil
- ✅ Redirect ke dashboard
- ✅ Klik "Jelajahi Kuis"
- ✅ Lihat **3 kuis**:
  1. Ulangan Aljabar Dasar
  2. Latihan Geometri (kode: GEO123)
  3. Kuis Tata Bahasa

---

#### **Test 2: Login Rudi**
```
Email: rudi@student.com
Password: password123
```

**Verifikasi:**
- ✅ Login berhasil
- ✅ Klik "Jelajahi Kuis"
- ✅ Lihat **1 kuis**:
  1. Ujian Tengah Semester (kode: UTS10B)

---

#### **Test 3: Access Control**

**Ahmad coba akses kuis Rudi:**
1. Copy URL kuis "Ujian Tengah Semester"
2. Login sebagai Ahmad
3. Paste URL di browser
4. **Expected:** ❌ Error 403 "Anda bukan anggota kelas ini"

---

## 📊 DATA SUMMARY

### **Users (Password semua: `password123`)**

| Role | Nama | Email |
|------|------|-------|
| Teacher | Pak Budi | budi.teacher@teka.com |
| Teacher | Bu Ani | ani.teacher@teka.com |
| Student | Ahmad | ahmad@student.com |
| Student | Siti | siti@student.com |
| Student | Rudi | rudi@student.com |
| Student | Dewi | dewi@student.com |
| Student | Andi | andi@student.com |

---

### **Student Access**

| Student | Kelas | Jumlah Kuis |
|---------|-------|-------------|
| Ahmad | MTK10A, BIND10 | 3 |
| Siti | MTK10A, BIND10 | 3 |
| Rudi | MTK10B | 1 |
| Dewi | MTK10B | 1 |
| Andi | BIND10 | 1 |

---

### **Quizzes (Published)**

| Kuis | Kelas | Kode Akses | Durasi |
|------|-------|------------|--------|
| Ulangan Aljabar | MTK10A | - | 30 min |
| Latihan Geometri | MTK10A | GEO123 | 45 min |
| Ujian Tengah Semester | MTK10B | UTS10B | 60 min |
| Kuis Tata Bahasa | BIND10 | - | 20 min |

---

## ✅ QUICK CHECKLIST

### **Data:**
- [ ] Dummy data berhasil diinsert
- [ ] Verifikasi 7 users di database
- [ ] Verifikasi 3 classes
- [ ] Verifikasi 5 quizzes

### **Backend:**
- [ ] npm run dev berhasil
- [ ] No errors di console
- [ ] Server running di port 5000

### **Frontend:**
- [ ] npm run dev berhasil
- [ ] Running di http://localhost:5173
- [ ] No errors di browser console

### **Login Ahmad:**
- [ ] Login berhasil
- [ ] Dashboard tampil
- [ ] "Jelajahi Kuis" menampilkan 3 kuis
- [ ] Bisa klik dan buka setiap kuis
- [ ] Stats cards menampilkan angka benar (Total: 3, Tersedia: 3, Kelas: 2)

### **Login Rudi:**
- [ ] Login berhasil
- [ ] "Jelajahi Kuis" menampilkan 1 kuis
- [ ] Hanya lihat "Ujian Tengah Semester"

### **Access Control:**
- [ ] Ahmad tidak bisa akses kuis Rudi (403)
- [ ] Rudi tidak bisa akses kuis Ahmad (403)
- [ ] Draft quiz tidak muncul untuk student

---

## 🔧 TROUBLESHOOTING

### **Problem: "Cannot connect to database"**
```bash
# Check MySQL running
# Check .env file di Backend:
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=teka_db
```

### **Problem: "Login failed - wrong password"**
```
Pastikan password: password123
Jika masih error, cek hash password di database
atau re-run seed_dummy_data.sql
```

### **Problem: "No quizzes shown"**
```
1. Cek dummy data sudah masuk:
   SELECT COUNT(*) FROM quizzes WHERE status='published';
   
2. Cek student enrollment:
   SELECT * FROM class_members WHERE id_user = 3; (Ahmad)
   
3. Restart backend & frontend
```

---

## 🎉 NEXT TESTING

Setelah basic test berhasil:

1. **Test Quiz Play:**
   - Klik kuis → Start Quiz
   - Jawab soal
   - Submit
   - Lihat hasil

2. **Test Quiz dengan Kode:**
   - Buka "Latihan Geometri"
   - Masukkan kode: GEO123
   - Start quiz

3. **Test Teacher View:**
   - Login Pak Budi
   - Lihat "Kuis Saya"
   - Verifikasi bisa lihat draft

4. **Test Quiz Submission:**
   - Complete quiz sebagai Ahmad
   - Check hasil di "Riwayat Kuis"
   - Verify score calculation

---

## 📝 NOTES

- **Data ini untuk DEVELOPMENT/TESTING only**
- **Jangan gunakan di PRODUCTION**
- **Password semua user sama: `password123`**
- **Waktu kuis: Valid sampai 31 Des 2024**

---

## 📞 HELP

Jika ada masalah, cek file dokumentasi lengkap:
- `CARA_INSERT_DUMMY_DATA.md` → Panduan detail insert data
- `CHANGELOG_ACCESS_CONTROL.md` → Detail perubahan access control
- `TESTING_CHECKLIST.md` → Checklist testing lengkap

---

**Happy Testing!** 🚀

---

**Version:** Revisi 4  
**Status:** ✅ Ready  
**Time:** ~5 minutes untuk setup complete
