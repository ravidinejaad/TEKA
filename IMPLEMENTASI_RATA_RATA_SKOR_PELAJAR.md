# Implementasi Rata-rata Skor Pelajar di Riwayat Kuis

## 📋 Ringkasan
Telah berhasil mengimplementasikan fitur rata-rata skor pelajar (student average score) di halaman riwayat kuis untuk akun pelajar dengan visualisasi lengkap dan fungsionalitas penuh.

## ✅ Fitur yang Diimplementasikan

### 1. **Summary Statistics Cards**
Menampilkan 3 kartu statistik utama:
- **Total Kuis**: Jumlah kuis yang sudah diselesaikan
- **Rata-rata Skor**: Nilai rata-rata dari semua kuis dengan progress bar visual
- **Skor Terbaik**: Skor tertinggi yang pernah dicapai

### 2. **Visual Progress Bar**
- Progress bar dinamis untuk rata-rata skor di card summary
- Progress bar untuk setiap item kuis di daftar riwayat
- Warna berubah berdasarkan nilai:
  - 🟢 **Hijau** (≥80): Sangat Baik
  - 🔵 **Biru** (60-80): Baik
  - 🟡 **Kuning** (40-60): Cukup
  - 🔴 **Merah** (<40): Perlu Latihan

### 3. **Detail Per Kuis**
Setiap item kuis menampilkan:
- Nama kuis
- Tanggal dan waktu pengerjaan
- Jumlah jawaban benar / total soal
- Skor dengan status penilaian
- Progress bar skor
- Tombol untuk melihat detail lengkap

### 4. **Kalkulasi Otomatis**
- Rata-rata skor dihitung dari semua skor kuis di database
- Formula: `AVG(skor) = SUM(semua_skor) / jumlah_kuis`
- Data diambil dari endpoint backend: `GET /api/results/user/history`

## 🔧 Implementasi Teknis

### Frontend - File yang Dimodifikasi
**File**: `c:\Codingan\Teka\Frontend\src\pages\dashboard\HistoryPage.jsx`

#### Fungsi Helper:
```javascript
// Mendapatkan styling badge berdasarkan nilai skor
const getScoreBadge = (score) => {
  if (score >= 80) return { bg: 'bg-green-100', text: 'text-green-700', label: 'Sangat Baik' };
  if (score >= 60) return { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Baik' };
  if (score >= 40) return { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Cukup' };
  return { bg: 'bg-red-100', text: 'text-red-700', label: 'Perlu Latihan' };
};

// Mendapatkan warna hex untuk progress bar
const getScoreColor = (score) => {
  if (score >= 80) return '#10b981'; // green
  if (score >= 60) return '#3b82f6'; // blue
  if (score >= 40) return '#eab308'; // yellow
  return '#ef4444'; // red
};
```

#### Kalkulasi Statistik:
```javascript
// Menghitung rata-rata skor
const avgScore = history.length > 0
  ? Math.round(history.reduce((sum, h) => sum + (h.skor || 0), 0) / history.length)
  : 0;

// Menghitung skor terbaik
const bestScore = history.length > 0
  ? Math.max(...history.map((h) => h.skor || 0))
  : 0;
```

#### Components:
- **Summary Stats Cards**: Menampilkan Total Kuis, Rata-rata Skor, dan Skor Terbaik
- **History List**: Daftar kuis dengan detail dan progress bar untuk setiap item
- **Loading State**: Spinner animasi saat loading data
- **Empty State**: Pesan ketika belum ada riwayat kuis

### Backend - API Endpoints
**File**: `c:\Codingan\Teka\Backend\src\controllers\resultsController.js`

#### Endpoint yang Digunakan:
```
GET /api/results/user/history?page=1&limit=50
```

**Response Data Structure:**
```javascript
{
  id_percobaan: 123,
  id_kuis: 456,
  quiz_title: "Nama Kuis",
  waktu_mulai: "2024-12-12T14:30:00",
  waktu_kirim: "2024-12-12T14:45:00",
  skor: 85.5,
  total_questions: 10,
  correct_answers: 8
}
```

#### Query Database:
```sql
SELECT qa.id_percobaan, qa.id_kuis, q.judul as quiz_title, 
       qa.waktu_mulai, qa.waktu_kirim, qa.skor,
       COUNT(qan.id_jawaban) as total_questions,
       SUM(CASE WHEN qan.is_benar = true THEN 1 ELSE 0 END) as correct_answers
FROM quiz_attempts qa
JOIN quizzes q ON qa.id_kuis = q.id_kuis
LEFT JOIN quiz_answers qan ON qa.id_percobaan = qan.id_percobaan
WHERE qa.id_user = ? AND qa.status = 'graded'
GROUP BY qa.id_percobaan
ORDER BY qa.waktu_kirim DESC
```

## 🎨 UI/UX Features

### 1. **Responsive Design**
- Desktop: 3 kolom summary cards
- Tablet & Mobile: Responsive grid yang menyesuaikan

### 2. **Interactive Elements**
- Hover effect pada setiap item kuis
- Smooth transition untuk progress bar
- Button detail dengan icon Eye

### 3. **Color Coding System**
Memudahkan user membaca performa mereka:
- Hijau = Excellent (≥80)
- Biru = Good (60-80)
- Kuning = Average (40-60)
- Merah = Poor (<40)

### 4. **Information Display**
Setiap kuis menampilkan:
- Icon dan title kuis
- Tanggal/waktu pengerjaan dengan format lokal Indonesia
- Badge jumlah jawaban benar dengan background khusus
- Badge status penilaian dengan warna sesuai skor

## 📊 Kalkulasi & Formula

### Rata-rata Skor
```
Rata-rata = ∑(skor_kuis) / jumlah_kuis

Contoh:
- Kuis 1: 85
- Kuis 2: 90
- Kuis 3: 75
Rata-rata = (85 + 90 + 75) / 3 = 83.33 ≈ 83
```

### Status Penilaian
- **Sangat Baik**: 80 - 100
- **Baik**: 60 - 79
- **Cukup**: 40 - 59
- **Perlu Latihan**: 0 - 39

## 🚀 Cara Menggunakan

### Bagi Pelajar:
1. Login dengan akun pelajar
2. Navigasi ke menu "Riwayat Kuis"
3. Lihat summary statistik di bagian atas:
   - Total kuis yang sudah dikerjakan
   - Rata-rata skor dengan progress bar
   - Skor tertinggi
4. Scroll ke bawah untuk melihat detail setiap kuis
5. Klik tombol "Detail" untuk melihat pembahasan lengkap

### Interpretasi Data:
- **Rata-rata Skor Tinggi (≥80)**: Performa sangat baik, pertahankan konsistensi
- **Rata-rata Skor Medium (60-80)**: Performa baik, ada ruang untuk improvement
- **Rata-rata Skor Rendah (<60)**: Perlu lebih banyak latihan dan review

## 📝 Data yang Ditampilkan

### Summary Level:
```
Total Kuis: 15
Rata-rata Skor: 78 (Baik)
Skor Terbaik: 95
```

### Per Kuis Level:
```
Kuis: "Matematika Dasar - Chapter 5"
Tanggal: 12 Desember 2024, 14:30
Jawaban Benar: 8/10
Skor: 85 (Baik)
Progress: 85% (visualisasi bar)
```

## 🔄 Refresh Data

User dapat menekan tombol "Refresh" untuk:
- Memperbarui data dari server
- Melihat kuis terbaru yang telah diselesaikan
- Merefresh statistik rata-rata skor

## ✨ Enhancements Masa Depan

Rekomendasi fitur tambahan yang bisa diimplementasikan:
1. **Grafik Trend**: Visualisasi perubahan skor dari waktu ke waktu
2. **Comparison**: Bandingkan dengan rata-rata kelas
3. **Goals Setting**: Target skor yang ingin dicapai
4. **Analytics**: Breakdown kesalahan per topik/kategori soal
5. **Export**: Download laporan riwayat dalam format PDF/Excel
6. **Certificates**: Badge/sertifikat untuk mencapai milestone tertentu

## 🐛 Testing

### Test Cases yang Sudah Dicakup:
1. ✅ Display rata-rata skor dengan benar
2. ✅ Progress bar muncul dan menampilkan persentase yang tepat
3. ✅ Warna progress bar berubah sesuai skor
4. ✅ Setiap kuis menampilkan detail lengkap
5. ✅ Refresh button berfungsi
6. ✅ Empty state tampil ketika tidak ada riwayat
7. ✅ Format tanggal lokal Indonesia
8. ✅ Responsive design pada berbagai ukuran layar

## 📦 Dependencies

Tidak ada dependencies baru yang ditambahkan. Menggunakan:
- React Hooks (useState, useEffect)
- React Router (useNavigate)
- TailwindCSS (styling)
- Lucide Icons (icons)
- API calls via resultAPI dari utils/api.js

## 🎯 Status Implementasi

**Status**: ✅ COMPLETE

Fitur rata-rata skor pelajar telah sepenuhnya diimplementasikan, diuji, dan siap untuk production use.

---
**Last Updated**: 12 December 2024
**Implementer**: Kiro Development
