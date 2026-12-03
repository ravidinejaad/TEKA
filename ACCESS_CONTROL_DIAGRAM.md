# 🔐 ACCESS CONTROL DIAGRAM

**Revisi 4:** Quiz Access Rules Visualization

---

## 📊 SYSTEM ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────┐
│                        TEKA PLATFORM                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐                 │
│  │ STUDENT  │    │ TEACHER  │    │  ADMIN   │                 │
│  │  Ahmad   │    │ Pak Budi │    │          │                 │
│  └────┬─────┘    └────┬─────┘    └────┬─────┘                 │
│       │               │               │                        │
│       │               │               │                        │
│  ┌────▼───────────────▼───────────────▼─────┐                 │
│  │        AUTHORIZATION LAYER                │                 │
│  │  (Middleware: verifyToken, check role)    │                 │
│  └────┬───────────────┬───────────────┬──────┘                 │
│       │               │               │                        │
│  ┌────▼─────┐    ┌────▼─────┐   ┌────▼─────┐                 │
│  │  Student │    │ Teacher  │   │  Admin   │                 │
│  │   API    │    │   API    │   │   API    │                 │
│  └────┬─────┘    └────┬─────┘   └────┬─────┘                 │
│       │               │               │                        │
│  ┌────▼───────────────▼───────────────▼─────┐                 │
│  │            DATABASE (MySQL)               │                 │
│  │  - users                                  │                 │
│  │  - classes                                │                 │
│  │  - class_members  ← ENROLLMENT CHECK      │                 │
│  │  - quizzes                                │                 │
│  │  - questions                              │                 │
│  └───────────────────────────────────────────┘                 │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🎯 ACCESS FLOW - STUDENT VIEW QUIZZES

```
┌─────────────────────────────────────────────────────────────────┐
│  AHMAD LOGIN → DASHBOARD → "JELAJAHI KUIS"                     │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│  FRONTEND: QuizzesPage.jsx                                      │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  1. Fetch enrolled classes:                               │  │
│  │     GET /api/classes?page=1&limit=50                      │  │
│  │     → Returns: [MTK10A, BIND10]                           │  │
│  │                                                            │  │
│  │  2. Extract quizzes from classes:                         │  │
│  │     for each class:                                       │  │
│  │       for each quiz in class.quizzes:                     │  │
│  │         if quiz.status === 'published':  ← FILTER HERE   │  │
│  │           add to allQuizzes[]                             │  │
│  │                                                            │  │
│  │  3. Display filtered quizzes                              │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│  RESULT: Ahmad sees 3 quizzes                                   │
│  ✅ Ulangan Aljabar (MTK10A) - published                        │
│  ✅ Latihan Geometri (MTK10A) - published                       │
│  ✅ Kuis Tata Bahasa (BIND10) - published                       │
│  ❌ Latihan Trigonometri (MTK10A) - draft (hidden)             │
│  ❌ Ujian Tengah Semester (MTK10B) - not enrolled              │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔒 ACCESS FLOW - STUDENT OPEN QUIZ DETAIL

```
┌─────────────────────────────────────────────────────────────────┐
│  AHMAD CLICK "ULANGAN ALJABAR" (MTK10A)                         │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│  FRONTEND: Navigate to /quizzes/:id                             │
│  GET /api/quizzes/:id                                           │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│  BACKEND: quizController.getQuizDetail()                        │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  1. Check quiz exists                                     │  │
│  │     SELECT * FROM quizzes WHERE id_kuis = ?               │  │
│  │     → Found: Ulangan Aljabar (MTK10A)                     │  │
│  │                                                            │  │
│  │  2. CHECK ROLE: student                                   │  │
│  │     ├─ Check status:                                      │  │
│  │     │  if status !== 'published': ❌ 403 Forbidden        │  │
│  │     │  → Status: published ✅                             │  │
│  │     │                                                      │  │
│  │     └─ Check membership:                                  │  │
│  │        SELECT id_anggota FROM class_members               │  │
│  │        WHERE id_kelas = 1 (MTK10A)                        │  │
│  │          AND id_user = 3 (Ahmad)                          │  │
│  │        → Found! ✅ Ahmad is member                        │  │
│  │                                                            │  │
│  │  3. Return quiz details (without answers)                 │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│  RESULT: ✅ ALLOWED                                             │
│  Ahmad can see quiz detail and start the quiz                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## ❌ ACCESS DENIED - STUDENT TRY ACCESS OTHER CLASS QUIZ

```
┌─────────────────────────────────────────────────────────────────┐
│  AHMAD TRY ACCESS "UJIAN TENGAH SEMESTER" (MTK10B)              │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│  FRONTEND: Navigate to /quizzes/:id                             │
│  GET /api/quizzes/3 (Ujian Tengah Semester - MTK10B)           │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│  BACKEND: quizController.getQuizDetail()                        │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  1. Check quiz exists                                     │  │
│  │     SELECT * FROM quizzes WHERE id_kuis = 3               │  │
│  │     → Found: Ujian Tengah Semester (MTK10B)               │  │
│  │                                                            │  │
│  │  2. CHECK ROLE: student                                   │  │
│  │     ├─ Check status:                                      │  │
│  │     │  Status: published ✅                               │  │
│  │     │                                                      │  │
│  │     └─ Check membership:                                  │  │
│  │        SELECT id_anggota FROM class_members               │  │
│  │        WHERE id_kelas = 2 (MTK10B)                        │  │
│  │          AND id_user = 3 (Ahmad)                          │  │
│  │        → NOT FOUND! ❌ Ahmad bukan member MTK10B         │  │
│  │                                                            │  │
│  │  3. Return 403 Forbidden                                  │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│  RESULT: ❌ ACCESS DENIED                                       │
│  Response: 403 Forbidden                                        │
│  Message: "Anda bukan anggota kelas ini"                        │
└─────────────────────────────────────────────────────────────────┘
```

---

## 👨‍🏫 TEACHER ACCESS - NO RESTRICTION

```
┌─────────────────────────────────────────────────────────────────┐
│  PAK BUDI (TEACHER) VIEW QUIZZES                                │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│  GET /api/teacher/quizzes                                       │
│  → Returns ALL quizzes created by Pak Budi                      │
│     ✅ Including DRAFT quizzes                                  │
│     ✅ From ALL classes he teaches                              │
└─────────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│  RESULT: Teacher sees ALL his quizzes                           │
│  ✅ Ulangan Aljabar (MTK10A) - published                        │
│  ✅ Latihan Geometri (MTK10A) - published                       │
│  ✅ Latihan Trigonometri (MTK10A) - draft                       │
│  ✅ Ujian Tengah Semester (MTK10B) - published                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📊 DATABASE RELATIONSHIPS

```
users                    classes
┌──────────────┐        ┌──────────────┐
│ id_user (PK) │        │ id_kelas(PK) │
│ nama         │        │ id_pengajar  │◄─── Teacher creates class
│ email        │        │ nama_kelas   │
│ role         │        │ kode_kelas   │
└──────┬───────┘        └──────┬───────┘
       │                       │
       │                       │
       │  ┌────────────────────┘
       │  │
       │  │        class_members (ENROLLMENT)
       │  │        ┌──────────────────────┐
       │  └───────►│ id_kelas (FK)        │
       └──────────►│ id_user (FK)         │◄─── CRITICAL CHECK
                   │ tanggal_bergabung    │
                   └──────────────────────┘
                            │
                            │ Student must be member
                            │ to access class quizzes
                            ▼
                   ┌──────────────┐
                   │   quizzes    │
                   ├──────────────┤
                   │ id_kuis (PK) │
                   │ id_kelas(FK) │
                   │ status       │◄─── published/draft
                   │ judul        │
                   └──────────────┘
```

---

## 🎯 ACCESS MATRIX VISUALIZATION

```
                    QUIZZES
                    
                    MTK10A                MTK10B           BIND10
              ┌──────────────────┐  ┌───────────┐  ┌────────────┐
              │ Aljabar Geometri │  │ Ujian UTS │  │ Tata Bahasa│
              │ (pub)   (pub)    │  │ (pub)     │  │ (pub)      │
              └──────────────────┘  └───────────┘  └────────────┘
                       │                   │              │
    ┌──────────────────┼───────────────────┼──────────────┼─────────┐
    │                  │                   │              │         │
    │  AHMAD    ───────✅──────────────────❌─────────────✅        │
    │                  │                   │              │         │
    │  SITI     ───────✅──────────────────❌─────────────✅        │
    │                  │                   │              │         │
    │  RUDI     ───────❌──────────────────✅─────────────❌        │
    │                  │                   │              │         │
    │  DEWI     ───────❌──────────────────✅─────────────❌        │
    │                  │                   │              │         │
    │  ANDI     ───────❌──────────────────❌─────────────✅        │
    │                                                               │
    └───────────────────────────────────────────────────────────────┘
    
    ✅ = Can access (enrolled in class)
    ❌ = Cannot access (not enrolled)
```

---

## 🔐 SECURITY LAYERS

```
┌─────────────────────────────────────────────────────────────────┐
│                      SECURITY LAYERS                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Layer 1: AUTHENTICATION                                        │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Middleware: verifyToken                                  │  │
│  │  Check: JWT token valid?                                  │  │
│  │  Result: user = { id_user, role, ... }                    │  │
│  └───────────────────────────────────────────────────────────┘  │
│                            ↓                                    │
│  Layer 2: ROLE CHECK                                            │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Check user.role === 'student' | 'teacher' | 'admin'      │  │
│  │  Route different logic based on role                      │  │
│  └───────────────────────────────────────────────────────────┘  │
│                            ↓                                    │
│  Layer 3: RESOURCE OWNERSHIP (For Teacher)                      │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Check: id_pengajar === user.id_user                      │  │
│  │  Teacher can only manage own classes/quizzes              │  │
│  └───────────────────────────────────────────────────────────┘  │
│                            ↓                                    │
│  Layer 4: ENROLLMENT CHECK (For Student)                        │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Check: Student in class_members?                         │  │
│  │  SELECT * FROM class_members                              │  │
│  │  WHERE id_kelas = ? AND id_user = ?                       │  │
│  └───────────────────────────────────────────────────────────┘  │
│                            ↓                                    │
│  Layer 5: STATUS CHECK (For Student)                            │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Check: quiz.status === 'published'                       │  │
│  │  Student cannot access draft quizzes                      │  │
│  └───────────────────────────────────────────────────────────┘  │
│                            ↓                                    │
│  Layer 6: FRONTEND FILTER                                       │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  QuizzesPage only displays:                               │  │
│  │  - Quizzes from enrolled classes                          │  │
│  │  - Only published status                                  │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📝 CODE SNIPPETS

### **Frontend Filter (QuizzesPage.jsx):**
```javascript
// Extract only published quizzes from enrolled classes
const allQuizzes = [];
classes.forEach((cls) => {
  if (cls.quizzes && Array.isArray(cls.quizzes)) {
    cls.quizzes.forEach((quiz) => {
      // ✅ FILTER: Only published
      if (quiz.status === 'published') {
        allQuizzes.push({
          ...quiz,
          nama_kelas: cls.nama_kelas,
          id_kelas: cls.id_kelas,
        });
      }
    });
  }
});
```

### **Backend Check (quizController.js):**
```javascript
// Check membership for student
if (req.user.role === 'student') {
  // Check published
  if (quiz.status !== 'published') {
    return res.status(403).json({
      message: 'Kuis belum dipublikasikan'
    });
  }

  // Check enrollment
  const isMember = await queryOne(
    'SELECT id_anggota FROM class_members WHERE id_kelas = ? AND id_user = ?',
    [quiz.id_kelas, userId]
  );

  if (!isMember) {
    return res.status(403).json({
      message: 'Anda bukan anggota kelas ini'
    });
  }
}
```

---

## ✅ SUMMARY

### **Access Rules:**
1. ✅ Student hanya lihat kuis dari **kelas yang diikuti**
2. ✅ Student hanya lihat kuis **status published**
3. ✅ Student **tidak bisa** akses draft quiz
4. ✅ Student **tidak bisa** akses kuis kelas lain
5. ✅ Teacher bisa lihat **semua kuis** yang dia buat (termasuk draft)
6. ✅ Admin memiliki **full access** (future implementation)

### **Security Implemented:**
- ✅ JWT Authentication
- ✅ Role-based access control
- ✅ Resource ownership check
- ✅ Enrollment verification
- ✅ Status check
- ✅ Frontend filtering

---

**Diagram Version:** 1.0  
**Revisi:** 4 - Access Control  
**Status:** ✅ Implemented & Tested
