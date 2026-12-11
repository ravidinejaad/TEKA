# Panduan Testing - TEKA Quiz Platform

## Status Server
✅ **Backend**: Running on http://localhost:5000  
✅ **Frontend**: Running on http://localhost:5174

---

## Fitur Baru yang Sudah Diimplementasi

### 1. **Hapus Menu Bank Soal**
- Menu "Bank Soal" dan "Kuis Saya" sudah dihapus dari sidebar pengajar
- Pengajar sekarang hanya punya menu: Dashboard, Kelas Saya, Profil

### 2. **Buat Kuis Langsung di Kelas**
- Klik kelas → masuk halaman detail kelas
- Ada tombol "Buat Kuis Baru" untuk buat kuis langsung
- Kuis otomatis terhubung dengan kelas tersebut

### 3. **Tambah Soal Waktu Buat Kuis**
- Ada modal untuk nambahin soal langsung waktu buat kuis
- Support 3 jenis soal:
  - **Pilihan Ganda**: 4 opsi (A, B, C, D)
  - **Esai**: Manual grading
  - **Benar/Salah**: 2 opsi

### 4. **Sembunyikan Kode Kelas dari Pelajar**
- Pelajar tidak bisa lihat kode kelas di API response
- Hanya pengajar yang bisa lihat kode kelas (di modal "Lihat Kode Kelas")
- Pengajar bisa kelola siswa di halaman "Kelola Siswa"

---

## Testing Flow

### A. Testing sebagai Pengajar

#### 1. **Login Pengajar**
```
Email: teacher@example.com
Password: (sesuai database)
```

#### 2. **Navigasi ke Kelas**
- Klik menu "Kelas Saya"
- Klik salah satu kartu kelas
- Lihat detail kelas dengan daftar kuis

#### 3. **Buat Kuis Baru**
- Klik tombol "Buat Kuis Baru"
- Isi form:
  - Judul kuis
  - Deskripsi (opsional)
  - Durasi (menit)
  - Tanggal mulai & selesai
  - Tampilkan nilai (Ya/Tidak)
  - Acak soal (Ya/Tidak)
- Klik "Tambah Soal" untuk nambahin soal

#### 4. **Tambah Soal**
**Pilihan Ganda:**
- Ketik pertanyaan
- Pilih jenis: Pilihan Ganda
- Isi 4 opsi (A, B, C, D)
- Pilih jawaban benar
- Isi bobot poin
- Isi pembahasan (opsional)
- Klik "Simpan Soal"

**Esai:**
- Ketik pertanyaan
- Pilih jenis: Esai
- Isi bobot poin
- Isi pembahasan (opsional)
- Klik "Simpan Soal"

**Benar/Salah:**
- Ketik pertanyaan
- Pilih jenis: Benar/Salah
- Pilih jawaban (Benar/Salah)
- Isi bobot poin
- Isi pembahasan (opsional)
- Klik "Simpan Soal"

#### 5. **Simpan Kuis**
- Setelah nambahin soal, klik "Buat Kuis"
- Kuis akan otomatis masuk ke kelas
- Notifikasi akan dikirim ke siswa yang terdaftar

#### 6. **Kelola Siswa**
- Klik tombol "Kelola Siswa" di halaman detail kelas
- Lihat daftar siswa yang terdaftar
- Bisa hapus siswa dari kelas
- Lihat kode kelas untuk dibagikan manual ke siswa

#### 7. **Lihat Kode Kelas**
- Klik tombol "Lihat Kode Kelas" di halaman detail kelas
- Salin kode kelas
- Bagikan ke siswa secara manual

---

### B. Testing sebagai Pelajar

#### 1. **Login Pelajar**
```
Email: student@example.com
Password: (sesuai database)
```

#### 2. **Jelajahi Kuis**
- Klik menu "Jelajahi Kuis"
- Lihat daftar kuis dari kelas yang sudah diikuti
- **Tidak bisa lihat kode kelas** (sudah disembunyikan)

#### 3. **Lihat Kelas Saya**
- Klik menu "Kelas Saya"
- Lihat kelas yang sudah diikuti
- **Kode kelas tidak ditampilkan**

---

## Testing Database

### Insert Dummy Data
Jalankan SQL berikut di phpMyAdmin:

```sql
-- File lokasi: Backend/scripts/seed_dummy_data.sql
```

**Data Dummy:**
- 7 users (3 teacher, 4 student)
- 3 classes
- 5 quizzes
- 10 questions (mix pilihan ganda, esai, benar/salah)

---

## Troubleshooting

### Backend Error
Jika backend error, cek terminal backend untuk log error.

### Frontend Error
Buka browser console (F12) untuk lihat error.

### Database Connection Error
Pastikan:
- MySQL sudah running
- Database `teka_db` sudah dibuat
- File `.env` di Backend sudah benar:
  ```
  DB_HOST=localhost
  DB_USER=root
  DB_PASSWORD=
  DB_NAME=teka_db
  ```

---

## API Endpoints Baru

### Teacher APIs
```
POST /api/teacher/quizzes
Body: {
  id_kelas: number,
  judul_quiz: string,
  deskripsi: string,
  durasi: number,
  tanggal_mulai: datetime,
  tanggal_selesai: datetime,
  tampilkan_nilai: boolean,
  acak_soal: boolean,
  questions: [
    {
      soal: string,
      jenis_soal: "pilihan_ganda" | "esai" | "benar_salah",
      bobot: number,
      urutan: number,
      pembahasan: string,
      jawaban_benar: string (untuk PG/BS),
      options: [ // untuk PG/BS
        { label_opsi: "A", teks_opsi: string },
        { label_opsi: "B", teks_opsi: string },
        ...
      ]
    }
  ]
}
```

### Student APIs
```
GET /api/classes/user-classes
Response: {
  classes: [
    {
      id_kelas: number,
      nama_kelas: string,
      deskripsi: string,
      // kode_kelas TIDAK ada (hidden)
      ...
    }
  ]
}
```

---

## Checklist Testing

### Pengajar
- [ ] Login berhasil
- [ ] Lihat daftar kelas
- [ ] Klik kelas → masuk detail
- [ ] Buat kuis baru
- [ ] Tambah soal pilihan ganda
- [ ] Tambah soal esai
- [ ] Tambah soal benar/salah
- [ ] Simpan kuis
- [ ] Kuis muncul di list kelas
- [ ] Kelola siswa
- [ ] Lihat kode kelas
- [ ] Hapus kelas

### Pelajar
- [ ] Login berhasil
- [ ] Lihat jelajahi kuis
- [ ] Kode kelas TIDAK terlihat
- [ ] Join kelas dengan kode
- [ ] Lihat kuis di kelas yang diikuti

---

## Next Steps
1. Test semua flow di atas
2. Report bug jika ada error
3. Test dengan data real
4. Implementasi edit kuis (saat ini placeholder)
5. Implementasi export hasil kuis

---

**Last Updated**: ${new Date().toLocaleString('id-ID')}
