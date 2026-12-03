# ✅ REVISI 4 - TESTING CHECKLIST

## Status: BUILD BERHASIL ✅
**Build Time:** ~8.35s  
**No Errors:** ✅  
**Syntax Fixed:** TeacherQuizzesPage.jsx duplicate code removed

---

## 🔧 IMMEDIATE TESTING REQUIRED (15-20 menit)

### **A. Backend Testing**
```bash
cd Backend
npm start
```
**Expected:** Server running on port 5000, no errors

### **B. Frontend Testing**
```bash
cd Frontend
npm run dev
```
**Expected:** Vite dev server on http://localhost:5173

---

## 🎯 CRITICAL TESTS - TEACHER ROLE

### **Test 1: Teacher - Kelas Saya (Harus TIDAK BLANK)**
1. Login sebagai teacher
2. Klik "Kelas Saya" di sidebar
3. **✅ EXPECTED:** Menampilkan daftar kelas teacher
4. **❌ BEFORE:** Blank putih / Error 404
5. **🔍 CHECK DevTools Console:** Tidak ada error API call ke `/api/teacher/classes`

### **Test 2: Teacher - Kuis Saya (Harus TIDAK BLANK)**
1. Login sebagai teacher
2. Klik "Kuis Saya" di sidebar
3. **✅ EXPECTED:** Menampilkan daftar kuis teacher
4. **❌ BEFORE:** Blank putih / Error 404
5. **🔍 CHECK DevTools Console:** Tidak ada error API call ke `/api/teacher/quizzes`

### **Test 3: Teacher - Create Kelas**
1. Klik "Buat Kelas Baru"
2. Isi form: nama kelas, deskripsi
3. Submit
4. **✅ EXPECTED:** Sukses, refetch data, modal close
5. **🔍 CHECK:** POST request ke `/api/teacher/classes`

### **Test 4: Teacher - Create Quiz**
1. Klik "Buat Kuis Baru"
2. Isi form: judul, deskripsi, pilih kelas, durasi
3. Submit
4. **✅ EXPECTED:** Sukses, refetch data, modal close
5. **🔍 CHECK:** POST request ke `/api/teacher/quizzes`

### **Test 5: Teacher - Delete Kelas**
1. Klik tombol delete pada salah satu kelas
2. Konfirmasi
3. **✅ EXPECTED:** Sukses, kelas terhapus dari list
4. **🔍 CHECK:** DELETE request ke `/api/teacher/classes/:id`

---

## 🎯 CRITICAL TESTS - STUDENT ROLE

### **Test 6: Student - Jelajah Kuis (Harus TIDAK REDIRECT ke `/`)**
1. Login sebagai student/user
2. Klik "Jelajah Kuis" di sidebar
3. **✅ EXPECTED:** Menampilkan halaman jelajah kuis
4. **❌ BEFORE:** Redirect ke landing page `/`
5. **🔍 CHECK DevTools Console:** User data harus ada `id`, `name`, `role`

### **Test 7: Student - Kuis Saya**
1. Login sebagai student
2. Klik "Kuis Saya" di sidebar
3. **✅ EXPECTED:** Menampilkan kuis yang pernah dikerjakan
4. **🔍 CHECK:** GET request ke `/api/student/attempts`

### **Test 8: Student - Attempt Quiz**
1. Pilih salah satu kuis di Jelajah Kuis
2. Klik "Mulai Kuis"
3. **✅ EXPECTED:** Redirect ke halaman pengerjaan kuis
4. **🔍 CHECK:** POST request ke `/api/student/attempts`

---

## 🎯 CRITICAL TESTS - AUTHENTICATION

### **Test 9: Login - User Data Structure**
1. Buka DevTools Console
2. Login sebagai teacher/student
3. **🔍 CHECK `localStorage.getItem('teka_user')`:**
   ```json
   {
     "id": 1,           // ✅ HARUS ADA
     "id_user": 1,      // ✅ HARUS ADA (backward compat)
     "name": "John",    // ✅ HARUS ADA
     "nama": "John",    // ✅ HARUS ADA (backward compat)
     "role": "teacher"  // ✅ HARUS ADA
   }
   ```

### **Test 10: Protected Routes - No Redirect**
1. Login sebagai student
2. Navigate ke berbagai halaman (Dashboard, Jelajah Kuis, Kuis Saya)
3. **✅ EXPECTED:** Tidak ada redirect ke `/`
4. **❌ BEFORE:** Mental terus ke landing page

---

## 🎯 ADMIN TESTS (Jika sudah ada akun admin)

### **Test 11: Admin - Dashboard**
1. Login sebagai admin
2. **✅ EXPECTED:** Menampilkan statistik lengkap
3. **🔍 CHECK:** GET requests ke `/api/admin/stats`

### **Test 12: Admin - User Management**
1. Klik "Users" di sidebar
2. **✅ EXPECTED:** Menampilkan daftar semua user
3. **🔍 CHECK:** GET request ke `/api/admin/users`

---

## 📊 DEBUGGING COMMANDS

### **Check API Endpoints (Backend Console)**
```bash
# Pastikan routes terdaftar
GET  /api/teacher/classes
GET  /api/teacher/quizzes
POST /api/teacher/classes
POST /api/teacher/quizzes
DELETE /api/teacher/classes/:id
DELETE /api/teacher/quizzes/:id
```

### **Check Frontend API Calls (Browser DevTools Network Tab)**
1. Buka Network tab
2. Filter: Fetch/XHR
3. **✅ EXPECTED pada Teacher Kelas:**
   - Request URL: `http://localhost:5000/api/teacher/classes`
   - Status: 200 OK
   - Response: `{ success: true, data: [...] }`

4. **❌ BEFORE (WRONG):**
   - Request URL: `http://localhost:5000/api/classes` ← SALAH!
   - Status: 404 Not Found

### **Check User Data (Browser DevTools Console)**
```javascript
// Paste di console
JSON.parse(localStorage.getItem('teka_user'))

// Expected output:
{
  id: 1,
  id_user: 1,
  name: "Teacher Name",
  nama: "Teacher Name",
  role: "teacher"
}
```

---

## ✅ SUCCESS CRITERIA

| Test | Status | Notes |
|------|--------|-------|
| Teacher - Kelas Saya (not blank) | ⬜ | |
| Teacher - Kuis Saya (not blank) | ⬜ | |
| Teacher - Create Kelas | ⬜ | |
| Teacher - Create Quiz | ⬜ | |
| Teacher - Delete Kelas | ⬜ | |
| Student - Jelajah Kuis (no redirect) | ⬜ | |
| Student - Kuis Saya | ⬜ | |
| Student - Attempt Quiz | ⬜ | |
| Login - User Data Complete | ⬜ | |
| Protected Routes - No Redirect | ⬜ | |

**PASS CRITERIA:** 10/10 tests passing ✅

---

## 🚀 NEXT STEPS (SETELAH TESTING PASS)

### **Phase 1: Notifications System (2-3 jam)**
- Backend: `notificationController.js`, `notificationRoutes.js`
- Frontend: `NotificationsPage.jsx`, `NotificationBell.jsx`
- Integration: Send notifications on quiz publish, grade available, etc.

### **Phase 2: Excel Import (2 jam)**
- Install `xlsx` library
- Create template download endpoint
- Create import endpoint `POST /api/teacher/questions/import`
- Add Import UI in TeacherQuestionsPage

### **Phase 3: Admin Full CRUD (1-2 jam)**
- Add admin CRUD endpoints for classes
- Add admin CRUD endpoints for quizzes
- Add UI modals in AdminClassesPage and AdminQuizzesPage

---

## ⚠️ IMPORTANT NOTES

1. **JANGAN push ke GitHub dulu** - User akan push manual setelah testing selesai
2. **Backend HARUS running** sebelum test frontend
3. **Gunakan DevTools Console** untuk debug authentication issues
4. **Gunakan DevTools Network** untuk debug API call issues
5. **Check localStorage** untuk verify user data structure

---

**Created:** Revisi 4  
**Author:** Kiro AI  
**Last Updated:** [Current Time]  
**Status:** READY FOR TESTING ✅
