# Testing Open Quiz Endpoint

## Prerequisites
1. Database sudah setup dengan schema
2. Backend running on http://localhost:5000
3. Test data sudah di-seed (run 004_seed_open_quiz_data.sql)

## Setup Database Test Data

### Option 1: Run Migration File
```bash
# From Backend directory
mysql -u root -p teka_db < src/database/004_seed_open_quiz_data.sql
```

### Option 2: Manual SQL
Connect to MySQL client and run:
```sql
USE teka_db;

-- Verify test data exists
SELECT * FROM users WHERE role IN ('student', 'teacher');
SELECT * FROM classes;
SELECT * FROM quizzes WHERE status = 'published';
SELECT * FROM quiz_attempts;
```

## API Testing

### 1. Test Authentication (Get Token)

**Endpoint:** `POST /api/auth/login`

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "student1@test.com",
    "password": "password123"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Login berhasil",
  "data": {
    "id_user": 3,
    "nama": "Student Test 1",
    "email": "student1@test.com",
    "role": "student",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Save token:**
```bash
TOKEN="paste-token-from-response"
```

### 2. Test Get Open Quizzes (Basic)

**Endpoint:** `GET /api/quizzes/open`

```bash
curl -X GET "http://localhost:5000/api/quizzes/open" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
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

**Verification:**
- [ ] `success` is `true`
- [ ] At least 3 quizzes in response
- [ ] All quizzes have `status_kuis: "terbuka"`
- [ ] All have `sisa_waktu > 0`
- [ ] `bisa_dikerjakan` is `true` for first attempt

### 3. Test Pagination

**Request:**
```bash
curl -X GET "http://localhost:5000/api/quizzes/open?page=1&limit=2" \
  -H "Authorization: Bearer $TOKEN"
```

**Verification:**
- [ ] `pagination.per_page` is `2`
- [ ] `pagination.total_pages` calculated correctly
- [ ] Only 2 quizzes returned (not more)

### 4. Test Search

**Request:**
```bash
curl -X GET "http://localhost:5000/api/quizzes/open?search=umum" \
  -H "Authorization: Bearer $TOKEN"
```

**Verification:**
- [ ] Only quizzes with "umum" in title/description returned
- [ ] Total in pagination reflects filtered count

### 5. Test Search - No Results

**Request:**
```bash
curl -X GET "http://localhost:5000/api/quizzes/open?search=nonexistent" \
  -H "Authorization: Bearer $TOKEN"
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Daftar kuis terbuka berhasil diambil",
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

### 6. Test No Member

If you have another student account not in any class:

**Request:**
```bash
curl -X GET "http://localhost:5000/api/quizzes/open" \
  -H "Authorization: Bearer $OTHER_TOKEN"
```

**Expected Response:**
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

### 7. Test Unauthorized

**Request (no token):**
```bash
curl -X GET "http://localhost:5000/api/quizzes/open"
```

**Expected Response:**
```json
{
  "success": false,
  "message": "Token tidak ditemukan"
}
```

### 8. Test Teacher Role

**Get teacher token:**
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "teacher@teka.test",
    "password": "password123"
  }'
```

**Request:**
```bash
curl -X GET "http://localhost:5000/api/quizzes/open" \
  -H "Authorization: Bearer $TEACHER_TOKEN"
```

**Verification:**
- [ ] Should still work (endpoint allows teachers)
- [ ] Returns quizzes if teacher is part of class

## Testing with Postman

1. **Create Environment:**
   - Variable: `token`
   - Variable: `base_url` = `http://localhost:5000`

2. **Login Request:**
   - Method: POST
   - URL: `{{base_url}}/api/auth/login`
   - Body (JSON):
   ```json
   {
     "email": "student1@test.com",
     "password": "password123"
   }
   ```
   - In Tests tab:
   ```javascript
   if (pm.response.code === 200) {
     var jsonData = pm.response.json();
     pm.environment.set("token", jsonData.data.token);
   }
   ```

3. **Get Open Quizzes Request:**
   - Method: GET
   - URL: `{{base_url}}/api/quizzes/open`
   - Headers:
     - Key: `Authorization`
     - Value: `Bearer {{token}}`

4. **Get Open Quizzes with Search:**
   - Method: GET
   - URL: `{{base_url}}/api/quizzes/open?search=umum`
   - Headers: Same as above

5. **Get Open Quizzes Paginated:**
   - Method: GET
   - URL: `{{base_url}}/api/quizzes/open?page=1&limit=2`
   - Headers: Same as above

## Automated Testing Script

**File:** `test-open-quiz.sh`

```bash
#!/bin/bash

BASE_URL="http://localhost:5000"
EMAIL="student1@test.com"
PASSWORD="password123"

echo "🧪 Testing Open Quiz Endpoint"
echo "================================"

# Step 1: Login
echo -e "\n1️⃣  Logging in..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")

TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
  echo "❌ Login failed"
  echo $LOGIN_RESPONSE
  exit 1
fi

echo "✅ Login successful"
echo "Token: ${TOKEN:0:20}..."

# Step 2: Get open quizzes
echo -e "\n2️⃣  Fetching open quizzes..."
QUIZ_RESPONSE=$(curl -s -X GET "$BASE_URL/api/quizzes/open" \
  -H "Authorization: Bearer $TOKEN")

echo "✅ Response received:"
echo $QUIZ_RESPONSE | python3 -m json.tool

# Step 3: Get open quizzes with pagination
echo -e "\n3️⃣  Testing pagination (page=1, limit=2)..."
PAGINATED=$(curl -s -X GET "$BASE_URL/api/quizzes/open?page=1&limit=2" \
  -H "Authorization: Bearer $TOKEN")

echo "✅ Paginated response:"
echo $PAGINATED | python3 -m json.tool

# Step 4: Test search
echo -e "\n4️⃣  Testing search..."
SEARCH=$(curl -s -X GET "$BASE_URL/api/quizzes/open?search=umum" \
  -H "Authorization: Bearer $TOKEN")

echo "✅ Search response:"
echo $SEARCH | python3 -m json.tool

echo -e "\n✅ All tests completed!"
```

**Run script:**
```bash
bash test-open-quiz.sh
```

## Debugging

### Check Database Connection
```sql
SELECT * FROM quizzes WHERE status = 'published' AND waktu_selesai > NOW();
```

### Check API Logs
Look for console output from server:
- Request logging
- SQL queries
- Errors

### Common Issues

1. **No quizzes returned**
   - Check if user is member of class
   - Verify quiz status = 'published'
   - Check if waktu_selesai > NOW()
   - Verify class_members table has entry

2. **400 Bad Request**
   - Check query parameters format
   - Verify page/limit are numbers

3. **500 Server Error**
   - Check server console for error details
   - Verify database connection
   - Check SQL syntax

4. **401 Unauthorized**
   - Verify token is valid
   - Check token hasn't expired
   - Include Authorization header

## Performance Testing

### Load Test with Apache Bench
```bash
# Install: apt-get install apache2-utils

ab -n 100 -c 10 \
  -H "Authorization: Bearer $TOKEN" \
  http://localhost:5000/api/quizzes/open
```

### Test with Many Students
Modify `004_seed_open_quiz_data.sql` to create more students and class memberships.

## Verification Checklist

- [ ] Database migrations applied
- [ ] Test data inserted successfully
- [ ] Server starts without errors
- [ ] Login endpoint works
- [ ] Get open quizzes returns correct data
- [ ] Pagination works correctly
- [ ] Search filters properly
- [ ] Unauthorized requests rejected
- [ ] Teacher can access endpoint
- [ ] Student not in class gets empty list
- [ ] Quiz times calculated correctly

## Next Steps

After successful testing:
1. Implement frontend components
2. Test integration between frontend and backend
3. Load test with realistic data volumes
4. User acceptance testing (UAT)
