# ⚡ QUICK TEST GUIDE - REVISI 4

## 🚀 START SERVERS (2 terminals)

**Terminal 1 - Backend:**
```bash
cd "d:\Kuliah\Matkul\Semester 3\Pemrograman Web\Code\Project Teka\TEKA\Backend"
npm start
```
✅ Expected: `Server running on port 5000`

**Terminal 2 - Frontend:**
```bash
cd "d:\Kuliah\Matkul\Semester 3\Pemrograman Web\Code\Project Teka\TEKA\Frontend"
npm run dev
```
✅ Expected: `Local: http://localhost:5173/`

---

## 🧪 CRITICAL TESTS (5-10 menit)

### **Test 1: Teacher - Kelas Saya** ⏱️ 2 min
1. Login as **teacher**
2. Click **"Kelas Saya"** in sidebar
3. ✅ **PASS:** Shows list of classes (not blank)
4. ❌ **FAIL:** Blank white screen / 404 error
5. 🔍 **Debug:** DevTools Network → Should call `/api/teacher/classes`

### **Test 2: Teacher - Kuis Saya** ⏱️ 2 min
1. Login as **teacher**
2. Click **"Kuis Saya"** in sidebar
3. ✅ **PASS:** Shows list of quizzes (not blank)
4. ❌ **FAIL:** Blank white screen / 404 error
5. 🔍 **Debug:** DevTools Network → Should call `/api/teacher/quizzes`

### **Test 3: Student - No Redirect** ⏱️ 2 min
1. Login as **student**
2. Click **"Jelajah Kuis"** in sidebar
3. ✅ **PASS:** Shows quiz list page
4. ❌ **FAIL:** Redirects to landing page `/`
5. 🔍 **Debug:** DevTools Console → Check `localStorage.getItem('teka_user')`

### **Test 4: User Data Structure** ⏱️ 1 min
1. Open **DevTools Console** (F12)
2. Paste and run:
   ```javascript
   JSON.parse(localStorage.getItem('teka_user'))
   ```
3. ✅ **PASS:** Shows `{id, id_user, name, nama, role}`
4. ❌ **FAIL:** Missing `id` or `name` fields
5. 🔍 **Fix:** Logout and login again

### **Test 5: Create Kelas** ⏱️ 2 min
1. Login as **teacher**
2. Click **"Buat Kelas Baru"**
3. Fill form and submit
4. ✅ **PASS:** Success toast, modal closes, kelas appears in list
5. ❌ **FAIL:** Error toast / doesn't appear
6. 🔍 **Debug:** DevTools Network → Check POST `/api/teacher/classes`

---

## 🔍 DEBUGGING QUICK REFERENCE

### **If Teacher Pages Blank:**
```javascript
// Open DevTools Console
// Check error message
console.log(error)

// Check API call
// Network tab → Filter: Fetch/XHR
// Look for: /api/teacher/classes or /api/teacher/quizzes
// Status should be: 200 OK
// If 404: Clear cache and hard reload (Ctrl+Shift+R)
```

### **If Student Redirects:**
```javascript
// Open DevTools Console
// Check user data
const user = JSON.parse(localStorage.getItem('teka_user'));
console.log(user);

// Should have:
// { id: 1, id_user: 1, name: "...", nama: "...", role: "student" }

// If missing id or name:
localStorage.removeItem('teka_user');
localStorage.removeItem('teka_token');
// Then login again
```

### **If API Errors:**
```bash
# Check Backend console for errors
# Common issues:
# - Database not connected
# - Migrations not run
# - Routes not registered

# Restart backend:
# Ctrl+C (stop)
# npm start (restart)
```

---

## ✅ PASS CRITERIA

| Test | Status | Notes |
|------|--------|-------|
| Teacher - Kelas Saya (not blank) | ⬜ | |
| Teacher - Kuis Saya (not blank) | ⬜ | |
| Teacher - Create Kelas | ⬜ | |
| Student - Jelajah Kuis (no redirect) | ⬜ | |
| User Data Structure Complete | ⬜ | |

**ALL PASS = ✅ READY FOR NEW FEATURES**

---

## 📋 DOCUMENTATION REFERENCE

- **Detailed Analysis:** `REVISI_4_ROOT_CAUSE_ANALYSIS.md`
- **Full Test List:** `TESTING_CHECKLIST.md` (12 tests)
- **Code Changes:** `REVISI_4_FIXES_APPLIED.md`
- **Status Summary:** `REVISI_4_COMPLETE_STATUS.md`
- **Visual Overview:** `REVISI_4_FINAL_STATUS.txt`

---

## 🚨 IMPORTANT

- ❌ **DO NOT push to GitHub yet** - You will push manually
- 🔍 **Use DevTools** - Console + Network tabs are your friends
- 📊 **Document issues** - If any test fails, note the error message
- ⏱️ **Quick tests** - Total time: ~10 minutes

---

**Status:** READY FOR TESTING ✅  
**Build:** SUCCESS ✅  
**Documentation:** COMPLETE ✅
