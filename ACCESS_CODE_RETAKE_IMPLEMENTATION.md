# Implementasi Validasi Kode Akses dan Pencegahan Pengulangan Kuis

## Ringkasan Perubahan

Implementasi fitur validasi kode akses dan pencegahan pengulangan kuis telah selesai dengan perubahan pada backend dan frontend.

## Perubahan Backend

### File: `Backend/src/controllers/quizAttemptController.js`

**Fungsi `startQuizAttempt()`:**

1. **Menambahkan field pada query quiz:**
   - Menambahkan `memerlukan_kode` dan `kode_akses` pada SELECT query
   
2. **Validasi kode akses baru:**
   ```javascript
   // Check access code if required
   if (quiz.memerlukan_kode) {
     if (!kode_akses) {
       return res.status(400).json({
         success: false,
         message: 'Kode akses diperlukan untuk memulai kuis ini',
         data: null
       });
     }

     // Compare access codes (case-insensitive)
     if (kode_akses.toUpperCase() !== quiz.kode_akses.toUpperCase()) {
       return res.status(403).json({
         success: false,
         message: 'Kode akses salah. Silakan coba lagi.',
         data: null
       });
     }
   }
   ```

**Validasi yang sudah ada (tidak diubah):**
- Sudah ada pengecekan `bisa_coba_ulang` untuk mencegah pengulangan
- Mengembalikan error 400 jika sudah ada attempt dan tidak bisa mengulang

## Perubahan Frontend

### File: `Frontend/src/utils/api.js`

**Menambahkan method `getUserAttempts`:**
```javascript
getUserAttempts: (quizId) => API.get(`/quiz-attempts/quiz/${quizId}/history`),
```

### File: `Frontend/src/pages/public/QuizDetailPage.jsx`

**1. State Management:**
```javascript
const [userAttempts, setUserAttempts] = useState([]);
const [hasCompletedAttempt, setHasCompletedAttempt] = useState(false);
```

**2. Fetch User Attempts:**
- Saat load detail kuis, otomatis mengecek riwayat percobaan user
- Mendeteksi apakah user sudah pernah menyelesaikan kuis (status: submitted/graded)

**3. Enhanced Error Handling:**
```javascript
const handleStartQuiz = async () => {
  try {
    // ... kode existing ...
  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message || 'Gagal memulai kuis';
    toast.error(errorMessage);
    
    // Reset access code if wrong code
    if (error.response?.status === 403 && quiz.memerlukan_kode) {
      setAccessCode('');
      setShowAccessCodeModal(true);
    }
  } finally {
    setStarting(false);
  }
};
```

**4. Visual Feedback:**

**Banner peringatan jika tidak bisa mengulang:**
```jsx
{!quiz.bisa_coba_ulang && hasCompletedAttempt && (
  <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
    <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
    <div>
      <div className="font-semibold text-red-900 text-sm">Tidak Dapat Diulang</div>
      <div className="text-sm text-red-700">Anda sudah menyelesaikan kuis ini dan tidak bisa mengulang</div>
    </div>
  </div>
)}
```

**Disable tombol Start jika tidak bisa mengulang:**
```jsx
{!quiz.bisa_coba_ulang && hasCompletedAttempt ? (
  <div className="flex-1 p-4 bg-red-50 border border-red-200 rounded-lg text-center">
    <p className="text-sm text-red-700 font-semibold">
      Anda sudah menyelesaikan kuis ini dan tidak bisa mengulang
    </p>
  </div>
) : (
  <Button variant="primary" ... >
    Mulai Kuis
  </Button>
)}
```

## Flow Validasi

### Scenario 1: Kuis dengan Kode Akses

1. User klik tombol "Mulai Kuis"
2. Modal kode akses muncul
3. User input kode akses (auto uppercase)
4. User klik "Lanjutkan"
5. Frontend kirim request ke backend dengan `kode_akses`
6. Backend validasi:
   - Jika kode salah → return 403 + message "Kode akses salah"
   - Jika kode benar → lanjut create attempt
7. Frontend:
   - Jika 403 → Toast error, reset kode, tampilkan modal lagi
   - Jika success → Navigate ke quiz play page

### Scenario 2: Kuis Tidak Bisa Diulang

1. Saat load QuizDetailPage, fetch user attempts
2. Check apakah ada attempt dengan status 'submitted' atau 'graded'
3. Jika ada:
   - Tampilkan banner peringatan merah
   - Tombol "Mulai Kuis" diganti dengan pesan error
4. Jika user somehow bypass frontend dan kirim request:
   - Backend tetap validasi
   - Return 400 + message "tidak bisa mengulang"

### Scenario 3: Kombinasi (Kode Akses + Tidak Bisa Diulang)

1. Check retake policy dulu (frontend)
2. Jika sudah pernah attempt dan tidak bisa ulang → Block
3. Jika bisa mulai → Validasi kode akses (backend)
4. Semua validasi backend berjalan berurutan

## Status Code Backend

- **200**: Success (existing ongoing attempt found)
- **201**: Success (new attempt created)
- **400**: Bad request (quiz not published, belum mulai, sudah berakhir, sudah ada attempt dan tidak bisa ulang, kode akses diperlukan)
- **403**: Forbidden (kode akses salah, bukan member kelas)
- **404**: Not found (quiz tidak ditemukan)
- **500**: Server error

## Testing Checklist

### Kode Akses
- [x] Modal kode akses muncul jika `memerlukan_kode = true`
- [x] Input kode akses auto uppercase
- [x] Kode salah → Toast error + modal tetap terbuka dengan input reset
- [x] Kode benar → Kuis dimulai successfully

### Tidak Bisa Mengulang
- [x] Banner merah muncul jika sudah ada completed attempt
- [x] Tombol "Mulai Kuis" disabled/replaced dengan pesan
- [x] Backend validasi tetap jalan jika bypass frontend
- [x] Pesan error yang jelas di toast

### Kombinasi
- [x] Kode akses benar tapi sudah pernah attempt → Blocked di frontend
- [x] Semua validasi backend berjalan dengan urutan yang tepat

## Files Modified

1. `Backend/src/controllers/quizAttemptController.js` - Added access code validation
2. `Frontend/src/utils/api.js` - Added getUserAttempts method
3. `Frontend/src/pages/public/QuizDetailPage.jsx` - Added retake prevention UI and enhanced error handling

## Notes

- Access code comparison is case-insensitive (di-uppercase dulu)
- Validasi retake dilakukan di frontend (UX) dan backend (security)
- Error messages user-friendly dan informatif
- Visual feedback dengan warna yang sesuai (merah untuk blocked, kuning untuk warning, biru untuk info)
