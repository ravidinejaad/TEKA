# Open Quiz Feature Documentation

## Overview
Fitur Open Quiz memungkinkan user (student) untuk melihat dan mengerjakan quiz yang masih terbuka (belum berakhir, status published). Fitur ini memberikan pengalaman user yang lebih baik dengan interface yang menampilkan:

- Daftar quiz yang tersedia dan dapat dikerjakan
- Status quiz (terbuka/ditutup)
- Waktu tersisa untuk mengerjakan
- Informasi attempts sebelumnya
- Status bisa dikerjakan atau tidak

## Database Changes

### New Columns Added (Migration 002)
Pada tabel `quizzes`:
- `memerlukan_kode` (BOOLEAN): Flag untuk memerlukan kode akses
- `kode_akses` (VARCHAR(10)): Kode akses untuk quiz

### New Seed Data (Migration 004)
File: `004_seed_open_quiz_data.sql`

Membuat 3 quiz yang berbeda untuk testing:
1. **Quiz Pengetahuan Umum** - Quiz standar yang terbuka selama 2 jam
2. **Quiz Sejarah** - Quiz dengan fitur retry dan menampilkan jawaban/pembahasan
3. **Quiz Rahasia** - Quiz yang memerlukan kode akses

Termasuk quiz attempts dan answers untuk data testing yang realistis.

## API Endpoints

### 1. Get Open Quizzes (NEW)

**Endpoint:** `GET /api/quizzes/open`

**Authentication:** Required (Student/Teacher)

**Query Parameters:**
```
page        : number (default: 1) - Halaman pagination
limit       : number (default: 10) - Item per halaman (max: 100)
search      : string (optional) - Cari berdasarkan judul atau deskripsi
```

**Request:**
```bash
curl -X GET "http://localhost:5000/api/quizzes/open?page=1&limit=10&search=matematika" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Daftar kuis terbuka berhasil diambil",
  "data": {
    "quizzes": [
      {
        "id_kuis": 1,
        "judul": "Kuis Pengetahuan Umum - Aktif",
        "deskripsi": "Kuis pengetahuan umum yang masih terbuka. Jawab semua pertanyaan dengan benar!",
        "durasi_menit": 30,
        "waktu_mulai": "2024-12-09T10:00:00.000Z",
        "waktu_selesai": "2024-12-09T12:00:00.000Z",
        "bisa_coba_ulang": false,
        "tampilkan_jawaban": false,
        "tampilkan_pembahasan": false,
        "memerlukan_kode": false,
        "created_at": "2024-12-09T08:00:00.000Z",
        "nama_kelas": "Kelas 10A - Matematika",
        "sudah_dikerjakan": 0,
        "skor_terakhir": null,
        "total_soal": 3,
        "sisa_waktu": 120,
        "status_kuis": "terbuka",
        "bisa_dikerjakan": true
      },
      {
        "id_kuis": 2,
        "judul": "Kuis Sejarah - Bisa Retry",
        "deskripsi": "Kuis sejarah yang dapat dikerjakan berkali-kali",
        "durasi_menit": 45,
        "waktu_mulai": "2024-12-09T10:30:00.000Z",
        "waktu_selesai": "2024-12-09T13:30:00.000Z",
        "bisa_coba_ulang": true,
        "tampilkan_jawaban": true,
        "tampilkan_pembahasan": true,
        "memerlukan_kode": false,
        "created_at": "2024-12-09T08:30:00.000Z",
        "nama_kelas": "Kelas 11B - Bahasa Indonesia",
        "sudah_dikerjakan": 1,
        "skor_terakhir": 85.00,
        "total_soal": 2,
        "sisa_waktu": 180,
        "status_kuis": "terbuka",
        "bisa_dikerjakan": true
      }
    ],
    "pagination": {
      "current_page": 1,
      "per_page": 10,
      "total": 3,
      "total_pages": 1
    }
  }
}
```

**Response (No Quizzes):**
```json
{
  "success": true,
  "message": "Tidak ada kuis yang tersedia",
  "data": {
    "quizzes": [],
    "pagination": {
      "current_page": 1,
      "per_page": 10,
      "total": 0,
      "total_pages": 0
    }
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "message": "Terjadi kesalahan saat mengambil daftar kuis terbuka",
  "data": null
}
```

## Response Data Structure

Setiap quiz dalam response memiliki struktur:

| Field | Type | Description |
|-------|------|-------------|
| id_kuis | number | ID unique quiz |
| judul | string | Judul quiz |
| deskripsi | string | Deskripsi quiz |
| durasi_menit | number | Durasi pengerjaan dalam menit |
| waktu_mulai | datetime | Waktu mulai quiz |
| waktu_selesai | datetime | Waktu selesai quiz |
| bisa_coba_ulang | boolean | Apakah bisa dikerjakan ulang |
| tampilkan_jawaban | boolean | Apakah menampilkan jawaban setelah selesai |
| tampilkan_pembahasan | boolean | Apakah menampilkan pembahasan setelah selesai |
| memerlukan_kode | boolean | Apakah memerlukan kode akses |
| created_at | datetime | Waktu dibuat |
| nama_kelas | string | Nama kelas pemilik quiz |
| sudah_dikerjakan | number | Berapa kali user sudah mengerjakan quiz ini |
| skor_terakhir | number/null | Skor terakhir user (null jika belum dikerjakan) |
| total_soal | number | Total jumlah soal dalam quiz |
| sisa_waktu | number | Sisa waktu dalam menit (negatif jika sudah ditutup) |
| status_kuis | string | Status: "terbuka" atau "ditutup" |
| bika_dikerjakan | boolean | Apakah user bisa mengerjakan quiz ini |

## Filtering Logic

### Who can see the quizzes?
- **Students**: Only quizzes dari classes yang mereka join
- **Teachers**: Can access via different endpoint (getClassQuizzes)

### Quiz Filter Conditions:
1. **Status**: Harus `published`
2. **Time**: `waktu_selesai > NOW()` (belum berakhir)
3. **Membership**: User harus member dari class

### Additional Flags:
- **status_kuis**: 
  - "terbuka" jika `sisa_waktu > 0`
  - "ditutup" jika `sisa_waktu <= 0`

- **bisa_dikerjakan**: 
  - `true` jika quiz terbuka AND (quiz bisa retry OR belum pernah dikerjakan)
  - `false` sebaliknya

## Usage Examples

### Example 1: Get all available quizzes
```bash
curl -X GET "http://localhost:5000/api/quizzes/open" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Example 2: Get quizzes with search
```bash
curl -X GET "http://localhost:5000/api/quizzes/open?search=matematika&page=1&limit=5" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Example 3: Get second page
```bash
curl -X GET "http://localhost:5000/api/quizzes/open?page=2&limit=10" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

## Frontend Implementation

### 1. Create Component for Open Quiz List
```javascript
// src/components/OpenQuizList.jsx
import { useEffect, useState } from 'react';
import { getOpenQuizzes } from '../utils/api';

export default function OpenQuizList() {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        const response = await getOpenQuizzes(page);
        setQuizzes(response.data.quizzes);
      } catch (error) {
        console.error('Error fetching quizzes:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchQuizzes();
  }, [page]);

  if (loading) return <div>Loading...</div>;

  return (
    <div className="open-quiz-list">
      {quizzes.map(quiz => (
        <div key={quiz.id_kuis} className="quiz-card">
          <h3>{quiz.judul}</h3>
          <p>{quiz.deskripsi}</p>
          <div className="quiz-info">
            <span>Durasi: {quiz.durasi_menit} menit</span>
            <span>Soal: {quiz.total_soal}</span>
            <span className={`status ${quiz.status_kuis}`}>
              {quiz.status_kuis === 'terbuka' 
                ? `Tersisa: ${quiz.sisa_waktu} menit`
                : 'Ditutup'}
            </span>
          </div>
          <button 
            disabled={!quiz.bisa_dikerjakan}
            onClick={() => handleStartQuiz(quiz.id_kuis)}
          >
            {quiz.sudah_dikerjakan > 0 ? 'Kerjakan Ulang' : 'Mulai Kuis'}
          </button>
        </div>
      ))}
    </div>
  );
}
```

### 2. Update API utility
```javascript
// src/utils/api.js
export async function getOpenQuizzes(page = 1, limit = 10, search = '') {
  const params = new URLSearchParams({
    page,
    limit,
    ...(search && { search })
  });

  return fetch(`/api/quizzes/open?${params}`, {
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  }).then(res => res.json());
}
```

## Testing

### Setup Test Data
1. Run migration SQL:
```bash
mysql -u root -p teka_db < src/database/004_seed_open_quiz_data.sql
```

2. Verify data:
```sql
SELECT * FROM quizzes WHERE status = 'published' AND waktu_selesai > NOW();
```

### Manual Testing Steps

1. **Login as Student**
   ```bash
   curl -X POST http://localhost:5000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"student1@test.com","password":"password123"}'
   ```

2. **Get Open Quizzes**
   ```bash
   curl -X GET "http://localhost:5000/api/quizzes/open" \
     -H "Authorization: Bearer [TOKEN]"
   ```

3. **Verify Response**
   - Harus ada quiz dengan status "terbuka"
   - `bisa_dikerjakan` harus true untuk quiz baru
   - `sudah_dikerjakan` harus 0 untuk quiz baru
   - `sisa_waktu` harus > 0

## Performance Considerations

### Database Queries:
- Menggunakan indexed columns (`id_kelas`, `status`, `waktu_selesai`)
- Pagination untuk menghindari loading semua data sekaligus
- Subqueries untuk additional fields dioptimalkan

### Optimization Tips:
1. Gunakan pagination untuk produksi
2. Add caching jika dataset besar
3. Consider adding search indexing untuk fulltext search

## Troubleshooting

### No quizzes returned
- Periksa apakah user adalah member dari class
- Verifikasi quiz status = 'published'
- Pastikan waktu_selesai > NOW()

### Wrong sisa_waktu calculation
- MySQL timezone harus sesuai server
- Verifikasi TIMESTAMPDIFF function working properly

### Permission denied
- Pastikan user authenticated
- Verifikasi class membership di database

## Future Enhancements

1. **Filter by Category**
   - Add category filter parameter

2. **Difficulty Level**
   - Add difficulty filter

3. **Upcoming Quizzes**
   - Show quizzes yang akan dimulai

4. **Quiz Bookmarking**
   - Save favorite quizzes

5. **Notifications**
   - Notify student ketika quiz baru dibuat
