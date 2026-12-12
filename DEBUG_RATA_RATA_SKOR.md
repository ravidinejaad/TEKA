# Debug Guide - Rata-rata Skor NaN Issue

## 🔍 Penyebab Masalah

NaN muncul biasanya karena:
1. **Tidak ada data quiz attempts** di database
2. **Data skor NULL atau invalid** 
3. **Query database tidak return hasil yang seharusnya**
4. **Frontend tidak parsing angka dengan benar**

## ✅ Solusi Step by Step

### Step 1: Check Database Data

Jalankan query berikut di MySQL:

```sql
USE teka_db;

-- 1. Cek berapa quiz attempts untuk student (id_user = 3)
SELECT COUNT(*) as total_attempts FROM quiz_attempts WHERE id_user = 3;

-- 2. Lihat detail quiz attempts
SELECT 
  id_percobaan, 
  id_kuis, 
  id_user, 
  skor, 
  status,
  waktu_mulai,
  waktu_kirim
FROM quiz_attempts 
WHERE id_user = 3
ORDER BY waktu_kirim DESC;

-- 3. Cek kalau ada soal/jawaban
SELECT COUNT(*) as total_quiz_answers 
FROM quiz_answers qa
JOIN quiz_attempts qa_attempts ON qa.id_percobaan = qa_attempts.id_percobaan
WHERE qa_attempts.id_user = 3;
```

**Expected Result**:
- Minimal ada 1 quiz attempt dengan status 'graded' dan skor > 0

### Step 2: Insert Test Data (Jika Belum Ada)

Jalankan file: `c:\Codingan\Teka\Backend\insert_test_data.sql`

Atau manual insert:

```sql
-- Insert quiz attempts untuk testing
INSERT INTO quiz_attempts (id_kuis, id_user, waktu_mulai, waktu_batas, waktu_kirim, skor, status)
VALUES 
(1, 3, NOW(), DATE_ADD(NOW(), INTERVAL 30 MINUTE), DATE_ADD(NOW(), INTERVAL -5 MINUTE), 85, 'graded'),
(2, 3, DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 30 MINUTE, DATE_SUB(NOW(), INTERVAL 1 DAY) + INTERVAL 25 MINUTE, 90, 'graded'),
(3, 3, DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 30 MINUTE, DATE_SUB(NOW(), INTERVAL 2 DAY) + INTERVAL 20 MINUTE, 75, 'graded');

-- Verify
SELECT * FROM quiz_attempts WHERE id_user = 3;
```

### Step 3: Test API Response

Request ke endpoint:

```bash
# 1. Dapatkan token dengan login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@teka.test", "password": "test123"}'

# Response akan berisi token

# 2. Gunakan token untuk call API
curl -X GET "http://localhost:5000/api/results/user/history?limit=50" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

# Expected Response:
{
  "success": true,
  "message": "Riwayat kuis berhasil diambil",
  "data": {
    "history": [
      {
        "id_percobaan": 3,
        "id_kuis": 3,
        "quiz_title": "Quiz Title",
        "waktu_mulai": "2024-12-10T...",
        "waktu_kirim": "2024-12-10T...",
        "skor": 75,
        "total_questions": 2,
        "correct_answers": 1
      },
      // ... more items
    ],
    "pagination": { ... }
  }
}
```

### Step 4: Check Frontend Console

1. Buka Chrome DevTools (F12)
2. Go to Console tab
3. Lihat ada error atau tidak
4. Network tab: Check API response yang di-return

**Common Errors**:
```javascript
// Error 1: Array is not defined
// Solution: Check if history array is properly initialized

// Error 2: Cannot read property 'skor' of undefined
// Solution: Add null checks di frontend

// Error 3: NaN when calculating average
// Solution: Ensure skor is number, not string
```

### Step 5: Verify Code Changes

Pastikan file sudah di-update:

**File: HistoryPage.jsx**
```javascript
// Harus ada konversi Number()
const score = Number(attempt.skor) || 0;

// Harus ada reduce dengan proper calculation
const avgScore = history.length > 0
  ? Math.round(history.reduce((sum, h) => {
      const score = Number(h.skor) || 0;
      return sum + score;
    }, 0) / history.length)
  : 0;
```

**File: resultsController.js**
```javascript
// Query harus correct:
const history = await query(
  `SELECT qa.id_percobaan, qa.id_kuis, q.judul as quiz_title, 
          qa.waktu_mulai, qa.waktu_kirim, qa.skor,
          COUNT(DISTINCT qq.id_soal) as total_questions,
          SUM(CASE WHEN qan.is_benar = true THEN 1 ELSE 0 END) as correct_answers
   FROM quiz_attempts qa
   JOIN quizzes q ON qa.id_kuis = q.id_kuis
   LEFT JOIN quiz_questions qq ON qa.id_kuis = qq.id_kuis
   LEFT JOIN quiz_answers qan ON qa.id_percobaan = qan.id_percobaan AND qan.is_benar = true
   WHERE qa.id_user = ? AND qa.status = ?
   GROUP BY qa.id_percobaan
   ORDER BY qa.waktu_kirim DESC
   LIMIT ? OFFSET ?`,
  [userId, 'graded', limitNum, offset]
);
```

## 🧪 Testing Checklist

- [ ] Database ada quiz_attempts dengan status 'graded'
- [ ] skor column berisi angka valid (bukan NULL)
- [ ] API endpoint return data dengan proper format
- [ ] Frontend console tidak ada error
- [ ] Number conversion di frontend berfungsi
- [ ] Math.round() return integer bukan NaN

## 📊 Expected vs Actual

### Expected:
```
History: [
  { skor: 85, ... },
  { skor: 90, ... },
  { skor: 75, ... }
]
Average Score: 83
Best Score: 90
```

### Actual (NaN):
```
Average Score: NaN
Best Score: NaN
```

## 🔧 Quick Fix

Jika sudah ada data tapi masih NaN, lakukan:

1. **Clear browser cache**
   - Ctrl + Shift + Delete (Chrome)
   - Clear All

2. **Restart servers**
   ```bash
   # Terminal 1 - Backend
   cd c:\Codingan\Teka\Backend
   npm start

   # Terminal 2 - Frontend  
   cd c:\Codingan\Teka\Frontend
   npm run dev
   ```

3. **Force refresh di browser**
   - Ctrl + F5 atau Cmd + Shift + R

4. **Check Network tab**
   - Open DevTools Network tab
   - Refresh page
   - Find `/api/results/user/history` request
   - Check response body
   - Ensure skor is number tidak string

## 📝 Log Output untuk Debug

Add console.log di HistoryPage.jsx:

```javascript
const fetchHistory = async () => {
  setLoading(true);
  try {
    const response = await resultAPI.getUserHistory({ limit: 50 });
    
    console.log('API Response:', response);  // <-- ADD THIS
    
    if (response?.success) {
      const historyData = response.data?.history || response.data || [];
      console.log('History Data:', historyData);  // <-- ADD THIS
      
      const avgScore = historyData.length > 0
        ? Math.round(historyData.reduce((sum, h) => {
            console.log('Item skor:', h.skor, 'Type:', typeof h.skor);  // <-- ADD THIS
            const score = Number(h.skor) || 0;
            console.log('Converted score:', score);  // <-- ADD THIS
            return sum + score;
          }, 0) / historyData.length)
        : 0;
      
      console.log('Calculated avgScore:', avgScore);  // <-- ADD THIS
      setHistory(historyData);
    }
  } catch (error) {
    console.error('Error:', error);  // Keep this
  } finally {
    setLoading(false);
  }
};
```

Buka console dan lihat output untuk identify di mana masalahnya.

## 🚨 Common Issues & Solutions

### Issue 1: skor is NULL in database
**Solution**: Update quiz_attempts set skor = 0 WHERE skor IS NULL;

### Issue 2: skor is string "85" not number
**Solution**: Convert dengan Number() di frontend atau cast di backend

### Issue 3: No quiz_attempts data
**Solution**: Insert test data seperti step 2

### Issue 4: status bukan 'graded'
**Solution**: Check grading logic di quizAttemptController

### Issue 5: query return empty array
**Solution**: Check user_id dan status filter di WHERE clause

## ✅ Verification Steps

Setelah fix, verify dengan:

```javascript
// 1. Check data fetch
console.log('History length:', history.length);  // Should be > 0

// 2. Check calculation
console.log('Avg Score:', avgScore);  // Should be number

// 3. Check rendering
// Open DevTools Inspector
// Find element: <p className="text-3xl font-bold">
// Content should be number tidak NaN
```

## 🎯 Final Checklist

- [ ] Database ada data quiz_attempts
- [ ] Data sudah di-grading
- [ ] skor column berisi valid numbers
- [ ] API return proper response
- [ ] Frontend convert Number() properly
- [ ] No console errors
- [ ] Display show angka bukan NaN
- [ ] Progress bar visible dan bergerak

---

Jika sudah cek semua dan masih NaN, provide:
1. Database query result
2. API response dari Postman/curl
3. Console log output
4. Browser DevTools screenshots
