# Troubleshooting Guide - Backend & Frontend Integration

## Issues Fixed in This Session

### 1. ✅ Admin Access Denied Error
**Error**: `"Anda tidak memiliki akses ke resource ini"`

**Root Causes**:
1. Frontend API path was wrong (`/users/all` instead of `/admin/users`)
2. Missing API helper functions for teacher and admin endpoints
3. Backend and frontend field name mismatches (database uses `id_kelas`, `id_kuis`, `nama_kelas` but frontend was using English names)

**Solutions Applied**:
- Updated `Frontend/src/utils/api.js`:
  - Fixed `adminAPI.getAllUsers()` from `/users/all` to `/admin/users`
  - Added `adminAPI.deleteUser()`, `adminAPI.getAllCategories()`, `adminAPI.createCategory()`, `adminAPI.deleteCategory()`
  - Added complete `teacherAPI` object with all methods
  
- Updated Admin Pages:
  - `AdminUsersPage.jsx` - Now uses `adminAPI.getAllUsers()` and handles both `nama` and `name` fields
  - `AdminCategoriesPage.jsx` - Uses `adminAPI.getAllCategories()`, `createCategory()`, `deleteCategory()`

- Updated Teacher Pages:
  - `TeacherDashboard.jsx` - Uses `teacherAPI.getStats()`
  - `TeacherClassesPage.jsx` - Uses `teacherAPI.getClasses()`, `createClass()`, `deleteClass()` with correct field names
  - `TeacherQuizzesPage.jsx` - Uses `teacherAPI.getQuizzes()`, `createQuiz()`, `deleteQuiz()` with correct field names

---

## Critical Field Mappings (Database vs Frontend)

### Users Table
```
Database    → Frontend
id_user     → id
nama        → name or nama
email       → email
role        → role (must be exactly: 'admin', 'teacher', 'student')
status_aktif → status_aktif or statusAktif
created_at  → createdAt or created_at
```

### Classes Table
```
Database    → Frontend  
id_kelas    → id or id_kelas
nama_kelas  → name or nama_kelas
kode_kelas  → kode_kelas or classCode
deskripsi   → description or deskripsi
id_pengajar → teacherId or id_pengajar
created_at  → createdAt or created_at
```

### Quizzes Table
```
Database      → Frontend
id_kuis       → id or id_kuis
judul         → title or judul
deskripsi     → description or deskripsi
id_kelas      → classId or id_kelas
durasi_menit  → duration or durasi_menit
waktu_mulai   → startTime or waktu_mulai
waktu_selesai → endTime or waktu_selesai
status        → status ('draft', 'published', 'closed')
created_at    → createdAt or created_at
```

---

## API Response Format Issue

### Problem
Frontend was accessing `response.data.data` but should access `response.data`

### Why
In `Frontend/src/utils/api.js`, the response interceptor returns `response.data`:

```javascript
API.interceptors.response.use(
  (response) => response.data,  // ← Returns just the data, not wrapped
  ...
)
```

### Solution
When using API responses:
```javascript
// ✅ CORRECT
const response = await adminAPI.getAllUsers();
const users = response.data;  // Access .data directly

// ❌ WRONG - Would be undefined
const users = response.data.data;
```

---

## Authorization/Role Issue Deep Dive

### Why "Tidak memiliki akses ke resource ini"?

1. **Token not being sent**: Check Authorization header in Network tab
   - Should be: `Authorization: Bearer <token>`

2. **Wrong role in JWT token**: Decode at jwt.io
   - Check `role` field matches database exactly
   - Database values must be: `'admin'`, `'teacher'`, or `'student'` (lowercase)

3. **Role-based authorization in routes**:
   ```javascript
   // Admin route (only admin)
   router.get('/admin/users', verifyToken, authorize('admin'), getAllUsers);
   
   // Teacher route (teacher OR admin)
   router.get('/teacher/classes', verifyToken, authorize('teacher', 'admin'), getTeacherClasses);
   
   // Student route (student only)
   router.post('/classes/join', verifyToken, authorize('student'), joinClass);
   ```

### How to Debug

```bash
# 1. Login and copy token from Network tab (Authorization header)
# 2. Go to jwt.io and paste token
# 3. Check "role" field in payload - should match one of: admin, teacher, student
# 4. Try endpoint with Postman using Bearer token
```

---

## Field Naming Pattern

### Backend (Database Naming)
- Uses snake_case: `id_user`, `nama_kelas`, `id_pengajar`, `created_at`
- Table names are snake_case: `users`, `classes`, `quizzes`
- Response keys use same as database

### Frontend Request Body
- Should use backend field names exactly:
  ```javascript
  // ✅ CORRECT
  teacherAPI.createClass({ 
    nama_kelas: 'Biologi 10A',
    deskripsi: 'Kelas biologi untuk kelas 10'
  })
  
  // ❌ WRONG
  teacherAPI.createClass({
    name: 'Biologi 10A',           // Wrong field
    description: 'Kelas biologi'   // Wrong field
  })
  ```

### Frontend Display
- Can use either backend names or camelCase for display:
  ```javascript
  // Both work
  <span>{class.nama_kelas}</span>
  <span>{class.name || class.nama_kelas}</span>
  ```

---

## Verifying API Connection

### Test Admin Endpoint
```bash
curl -X GET http://localhost:5000/api/admin/users \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json"

# Expected Response
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Admin User",
      "email": "admin@example.com",
      "role": "admin",
      "status_aktif": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### Test Teacher Endpoint
```bash
curl -X GET http://localhost:5000/api/teacher/classes \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json"

# Expected Response
{
  "success": true,
  "data": [
    {
      "id_kelas": 1,
      "nama_kelas": "Biologi 10A",
      "kode_kelas": "BIO10A",
      "deskripsi": "Kelas biologi",
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

---

## Common Mistakes & Fixes

### Mistake 1: Using Wrong Field Names
```javascript
// ❌ WRONG
state.setNewClass({
  name: 'Biologi',           
  description: 'Kelas biologi'
})

// ✅ CORRECT
state.setNewClass({
  nama_kelas: 'Biologi',
  deskripsi: 'Kelas biologi'
})
```

### Mistake 2: Accessing Nested Data Wrong
```javascript
// ❌ WRONG - response.data already unwrapped
const users = response.data.data

// ✅ CORRECT
const users = response.data
```

### Mistake 3: Not Handling Field Variants
```javascript
// When response could have either format:
<td>{user.name || user.nama}</td>
<td>{class.id_kelas || class.id}</td>
<td>{quiz.judul || quiz.title}</td>
```

### Mistake 4: Wrong HTTP Method
```javascript
// ✅ CORRECT
API.delete(`/admin/users/${id}`)      // DELETE
API.post('/admin/categories', data)   // POST
API.get('/admin/users')               // GET
API.put(`/admin/users/${id}`, data)   // PUT
```

---

## Files Modified in This Session

### Frontend
- ✅ `src/utils/api.js` - Fixed endpoints and added teacherAPI
- ✅ `src/pages/admin/AdminUsersPage.jsx` - Updated to use correct API
- ✅ `src/pages/admin/AdminCategoriesPage.jsx` - Updated to use correct API
- ✅ `src/pages/teacher/TeacherDashboard.jsx` - Uses teacherAPI
- ✅ `src/pages/teacher/TeacherClassesPage.jsx` - Uses teacherAPI with correct fields
- ✅ `src/pages/teacher/TeacherQuizzesPage.jsx` - Uses teacherAPI with correct fields

### Backend
- ✅ `src/routes/adminRoutes.js` - Already correct
- ✅ `src/routes/teacherRoutes.js` - Already correct
- ✅ `src/middleware/auth.js` - Already correct with authorize()

### Documentation
- ✅ `API_FIX_GUIDE.md` - Full API integration guide
- ✅ `TROUBLESHOOTING_GUIDE.md` - This file

---

## Next Steps to Verify Everything Works

1. **Test Admin Access**:
   - Login as admin user
   - Navigate to Admin → Kelola Pengguna
   - Should see list of all users
   - Try deleting a user

2. **Test Admin Categories**:
   - Navigate to Admin → Kategori
   - Create new category
   - See it appear in list
   - Delete it

3. **Test Teacher Access**:
   - Login as teacher user
   - Navigate to Teacher → Kelas Saya
   - Create new class
   - See kode_kelas generated
   - Try deleting class

4. **Test Teacher Quizzes**:
   - Navigate to Teacher → Kuis Saya
   - Create new quiz
   - See it in list
   - Try deleting quiz

5. **Test Student Limitation**:
   - Login as student
   - Try accessing /admin/users (should get 403)
   - Try accessing /teacher/classes (should get 403)
   - Should only see their enrolled classes

---

## Performance Notes

- All API calls use correct Authorization headers
- Response unwrapping happens once in interceptor
- No double-nesting of response data
- Database field names preserved for consistency

