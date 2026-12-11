# Open Quiz Feature - Quick Start Guide

## 🚀 TL;DR - What Was Done

A new API endpoint `GET /api/quizzes/open` was created that returns a list of:
- **Published** quiz
- **Not ended** (waktu_selesai > NOW)
- From **classes the student is member of**
- With **additional status info** per student (attempted count, score, can retry)

## 📦 What You Get

### Backend Implementation ✅
- New controller method: `getOpenQuizzes()`
- New API route: `GET /api/quizzes/open`
- Database test data with 3 sample quizzes
- Full documentation

### Documentation ✅
- API documentation with examples
- Frontend implementation guide with React components
- Testing guide with curl/Postman examples
- This quick start guide

## 🎯 For Developers

### 1. Backend - Apply Changes

**Files already modified:**
- ✅ `src/controllers/quizController.js` - Added `getOpenQuizzes()` function
- ✅ `src/routes/quizRoutes.js` - Added `/open` route

**What you need to do:**
1. No code changes needed if you pulled/copied the files
2. Apply database migration (see step 2)

### 2. Backend - Setup Database

Run test data migration:

```bash
# Option A: Using mysql command
mysql -u root -p teka_db < src/database/004_seed_open_quiz_data.sql

# Option B: Using MySQL Workbench
# 1. Open MySQL Workbench
# 2. File → Open SQL Script
# 3. Select 004_seed_open_quiz_data.sql
# 4. Execute (Cmd+Enter or click Execute)

# Option C: Verify data was inserted
mysql -u root -p
USE teka_db;
SELECT judul, status, waktu_selesai FROM quizzes WHERE status = 'published';
```

### 3. Backend - Start Server

```bash
cd Backend

# Install dependencies (if not done)
npm install

# Start server
npm start

# Should see: ✅ Server running on http://localhost:5000
```

### 4. Test API Endpoint

```bash
# 1. Get student token
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student1@test.com","password":"password123"}'

# Copy token from response

# 2. Get open quizzes
curl -X GET "http://localhost:5000/api/quizzes/open" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

# 3. Should see 3 quizzes in the response
```

### 5. Frontend - Add Components (Optional)

**Install dependencies:**
```bash
cd Frontend
npm install
```

**Create new files:**

1. `src/utils/api.js` - Add `getOpenQuizzes()` function
   - See: `OPEN_QUIZ_FRONTEND_GUIDE.md` → Implementation Steps → Step 1

2. `src/components/OpenQuizCard.jsx` - Quiz card component
   - See: `OPEN_QUIZ_FRONTEND_GUIDE.md` → Implementation Steps → Step 2

3. `src/components/OpenQuizList.jsx` - Main list component
   - See: `OPEN_QUIZ_FRONTEND_GUIDE.md` → Implementation Steps → Step 3

4. `src/components/OpenQuizList.scss` - Styling
   - See: `OPEN_QUIZ_FRONTEND_GUIDE.md` → Implementation Steps → Step 4

5. Update `src/pages/StudentDashboard.jsx` - Add OpenQuizList component
   - See: `OPEN_QUIZ_FRONTEND_GUIDE.md` → Implementation Steps → Step 5

**Start frontend:**
```bash
npm run dev
```

## 📋 API Response Example

```json
{
  "success": true,
  "message": "Daftar kuis terbuka berhasil diambil",
  "data": {
    "quizzes": [
      {
        "id_kuis": 1,
        "judul": "Kuis Pengetahuan Umum - Aktif",
        "deskripsi": "Kuis yang masih terbuka",
        "durasi_menit": 30,
        "waktu_mulai": "2024-12-09T10:00:00Z",
        "waktu_selesai": "2024-12-09T12:00:00Z",
        "bisa_coba_ulang": false,
        "nama_kelas": "Kelas 10A",
        "sudah_dikerjakan": 0,        // How many times attempted
        "skor_terakhir": null,         // Last score (null if not attempted)
        "total_soal": 3,               // Number of questions
        "sisa_waktu": 120,             // Minutes remaining
        "status_kuis": "terbuka",      // "terbuka" or "ditutup"
        "bisa_dikerjakan": true        // Whether student can attempt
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

## 🔍 Key Endpoint Details

### Endpoint: `GET /api/quizzes/open`

**Query Parameters (optional):**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10, max: 100)
- `search` - Search in judul/deskripsi

**Examples:**
```bash
# Get page 1
/api/quizzes/open

# Get page 2 with 5 items per page
/api/quizzes/open?page=2&limit=5

# Search for "matematika"
/api/quizzes/open?search=matematika

# Combine everything
/api/quizzes/open?page=1&limit=10&search=umum
```

**Authentication:** Required (Bearer token)

**Response:** List of open quizzes with metadata

## 🧪 Quick Test

### Copy-Paste Testing

**Terminal 1 - Start Backend:**
```bash
cd Backend
npm start
```

**Terminal 2 - Run Tests:**
```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"student1@test.com","password":"password123"}' \
  | grep -o '"token":"[^"]*' | cut -d'"' -f4)

# Get open quizzes
curl -s http://localhost:5000/api/quizzes/open \
  -H "Authorization: Bearer $TOKEN" | python3 -m json.tool
```

**Expected Result:**
- 3 quizzes in response
- All with `status_kuis: "terbuka"`
- All with `bisa_dikerjakan: true`

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| `OPEN_QUIZ_DOCUMENTATION.md` | Full API documentation with all details |
| `OPEN_QUIZ_FRONTEND_GUIDE.md` | Complete frontend implementation with code |
| `OPEN_QUIZ_IMPLEMENTATION_SUMMARY.md` | What was implemented and why |
| `Backend/TESTING_OPEN_QUIZ.md` | Detailed testing guide |
| This file | Quick start guide |

## 🎓 Code Examples

### JavaScript - Get Open Quizzes
```javascript
const token = localStorage.getItem('token');
const response = await fetch('http://localhost:5000/api/quizzes/open', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
const data = await response.json();
console.log(data.data.quizzes);
```

### React - Display Quiz Card
```jsx
function QuizCard({ quiz }) {
  return (
    <div className="quiz-card">
      <h3>{quiz.judul}</h3>
      <p>Durasi: {quiz.durasi_menit} menit</p>
      <p>Waktu tersisa: {quiz.sisa_waktu} menit</p>
      <button disabled={!quiz.bisa_dikerjakan}>
        {quiz.sudah_dikerjakan > 0 ? 'Kerjakan Ulang' : 'Mulai'}
      </button>
    </div>
  );
}
```

## 🐛 Troubleshooting

### "No quizzes returned"
1. Check database has test data:
   ```sql
   SELECT * FROM quizzes WHERE status = 'published';
   ```

2. Verify student is in a class:
   ```sql
   SELECT * FROM class_members WHERE id_user = 3;
   ```

3. Check quiz dates:
   ```sql
   SELECT judul, waktu_selesai FROM quizzes 
   WHERE waktu_selesai > NOW();
   ```

### "401 Unauthorized"
- Token missing or expired
- Use fresh token from login

### "500 Server Error"
- Check server console for error message
- Verify database connection
- Check if all files were modified correctly

## ✅ Verification Checklist

- [ ] Backend files modified (`quizController.js`, `quizRoutes.js`)
- [ ] Database migration applied (`004_seed_open_quiz_data.sql`)
- [ ] Server starts without errors
- [ ] API endpoint returns quizzes
- [ ] Can login with student account
- [ ] Token works with endpoint
- [ ] Pagination works
- [ ] Search works
- [ ] (Optional) Frontend components created
- [ ] (Optional) Can see quizzes in UI

## 🚀 Next Steps

1. **Backend Only:**
   - API is ready for integration
   - Share endpoint docs with frontend team
   - Run performance tests with larger datasets

2. **Full Implementation:**
   - Create frontend components
   - Integrate with student dashboard
   - Test end-to-end
   - Deploy to production

3. **Future Enhancements:**
   - Add category filters
   - Add difficulty level filters
   - Show upcoming quizzes
   - Add notifications

## 📞 Need Help?

1. Check documentation files (see list above)
2. Review test cases in `TESTING_OPEN_QUIZ.md`
3. Check error messages in server console
4. Verify database setup with SQL queries

## 📊 Summary

**What you're implementing:**
- Feature for students to view available quizzes
- Real-time status of each quiz (open/closed)
- Personalized student data (attempts, scores)
- Search and pagination support

**Technology:**
- Backend: Express.js, MySQL
- Frontend: React (optional)
- Authentication: JWT

**Files Changed:**
- 2 backend files modified
- 1 database migration
- 5 frontend components (optional)

**Expected Result:**
- Students can see all open quizzes from their classes
- Can see detailed info and attempt history
- Can navigate to take quiz
- Real-time calculation of remaining time
