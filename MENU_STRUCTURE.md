# STRUKTUR MENU TEKA - REVISI 4

**Update Terakhir:** Revisi 4 - Menu Consolidation  
**Dokumentasi:** Struktur menu lengkap untuk semua role

---

## 🎓 STUDENT MENU

### **Sidebar Navigation:**
```
┌─────────────────────────────────────────┐
│  🎯 Dashboard                           │  → /dashboard
│  📚 Jelajahi Kuis                       │  → /quizzes
│  🎓 Kelas Saya                          │  → /dashboard/classes
│  📜 Riwayat Kuis                        │  → /dashboard/history
│  👤 Profil Akun                         │  → /dashboard/profile
└─────────────────────────────────────────┘
```

### **Detail Halaman:**

#### 1. **Dashboard** (`/dashboard`)
- Statistik pribadi student
- Ringkasan kuis terbaru
- Aktivitas terakhir

#### 2. **Jelajahi Kuis** (`/quizzes`) ⭐ ENHANCED
**Fitur:**
- 📊 Stats Cards: Total Kuis, Kuis Aktif, Kelas Diikuti
- 🔍 Search: Cari berdasarkan judul/kelas
- 🏷️ Filter Tab: "Semua Kuis" atau "Kuis Aktif"
- 📂 Filter Kelas: Dropdown pilih kelas
- 🎴 Quiz Cards: Grid view dengan info lengkap

**Fungsi Gabungan:**
- ✅ Menampilkan SEMUA kuis dari kelas yang diikuti
- ✅ Filter status (all/published)
- ✅ Filter per kelas
- ✅ Search functionality

#### 3. **Kelas Saya** (`/dashboard/classes`)
- Daftar kelas yang diikuti
- Klik kelas → masuk ke Class Detail Page
- Info guru dan jumlah kuis per kelas

#### 4. **Class Detail Page** (`/dashboard/class-detail?classId=X`)
- Header kelas (nama, deskripsi, guru)
- Daftar kuis dalam kelas tersebut
- Status badge untuk setiap kuis
- Validasi kode akses jika diperlukan

#### 5. **Riwayat Kuis** (`/dashboard/history`)
- Daftar kuis yang pernah dikerjakan
- Skor dan tanggal pengerjaan
- Link ke hasil detail

#### 6. **Profil Akun** (`/dashboard/profile`)
- Info pribadi student
- Edit profil
- Ubah password

---

## 👨‍🏫 TEACHER MENU

### **Sidebar Navigation:**
```
┌─────────────────────────────────────────┐
│  🎯 Dashboard                           │  → /teacher/dashboard
│  📖 Bank Soal                           │  → /teacher/questions
│  🎓 Kelas Saya                          │  → /teacher/classes
│  📝 Kuis Saya                           │  → /teacher/quizzes
│  👤 Profil Akun                         │  → /teacher/profile
└─────────────────────────────────────────┘
```

### **Detail Halaman:**

#### 1. **Dashboard** (`/teacher/dashboard`)
- Statistik pengajaran
- Ringkasan kelas & kuis
- Aktivitas student

#### 2. **Bank Soal** (`/teacher/questions`)
- Daftar semua soal
- Create/Edit/Delete soal
- **FITUR BARU:** Import soal dari Excel
- **FITUR BARU:** Download template Excel

#### 3. **Kelas Saya** (`/teacher/classes`)
- Daftar kelas yang diajar
- Create/Edit kelas
- Kelola student per kelas

#### 4. **Kuis Saya** (`/teacher/quizzes`)
- Daftar kuis yang dibuat
- Create/Edit/Delete kuis
- Publish/Close kuis
- Lihat hasil student

#### 5. **Profil Akun** (`/teacher/profile`)
- Info pribadi teacher
- Edit profil

---

## 👨‍💼 ADMIN MENU

### **Sidebar Navigation:**
```
┌─────────────────────────────────────────┐
│  🎯 Dashboard                           │  → /admin/dashboard
│  👥 Kelola Pengguna                     │  → /admin/users
│  📝 Pengelolaan Kuis                    │  → /admin/quizzes
│  🎓 Pengelolaan Kelas                   │  → /admin/classes
└─────────────────────────────────────────┘
```

### **Detail Halaman:**

#### 1. **Dashboard** (`/admin/dashboard`)
- Statistik platform keseluruhan
- Total users, kelas, kuis
- Aktivitas sistem

#### 2. **Kelola Pengguna** (`/admin/users`)
- Daftar semua user (student, teacher, admin)
- Create/Edit/Delete user
- Ubah role user

#### 3. **Pengelolaan Kuis** (`/admin/quizzes`)
- Daftar semua kuis di platform
- **CRUD penuh** (Create/Read/Update/Delete)
- Publish/Close kuis dari admin
- Lihat statistik kuis

#### 4. **Pengelolaan Kelas** (`/admin/classes`)
- Daftar semua kelas di platform
- **CRUD penuh** (Create/Read/Update/Delete)
- Assign teacher ke kelas
- Kelola student enrollment

---

## 🔔 NOTIFIKASI (SEMUA ROLE)

**Akses:** Top Navbar - Bell Icon

**Route:** `/notifications`

**Fitur:**
- Daftar notifikasi
- Filter: Semua, Belum Dibaca
- Mark as read
- Delete notifikasi
- Badge counter (unread count)

**Auto-triggered Events:**
- Student join kelas → notif ke teacher
- Kuis dipublikasikan → notif ke student
- Quiz attempt completed → notif ke teacher
- Deadline approaching → notif ke student

---

## 📊 PERBANDINGAN MENU REVISI 3 vs REVISI 4

### **Student Menu:**
| **Revisi 3**          | **Revisi 4**          | Status      |
|-----------------------|-----------------------|-------------|
| Dashboard             | Dashboard             | ✅ Sama     |
| Jelajah Kuis          | Jelajahi Kuis         | ⭐ Enhanced |
| Kelas Saya            | Kelas Saya            | ✅ Sama     |
| **Kuis Terdaftar**    | ❌ DIHAPUS            | 🗑️ Merged   |
| Riwayat Kuis          | Riwayat Kuis          | ✅ Sama     |
| Profil Akun           | Profil Akun           | ✅ Sama     |

**Total Menu:** 6 → 5 (lebih streamlined)

---

## 🎨 DESAIN PATTERN

### **Color Scheme:**
- **Primary:** Purple (`bg-purple-600`)
- **Secondary:** Slate (`text-slate-900`)
- **Success:** Green (`text-green-600`)
- **Warning:** Yellow (`text-yellow-600`)
- **Danger:** Red (`text-red-600`)

### **Menu States:**
- **Active:** `bg-purple-600 text-white`
- **Inactive:** `bg-slate-100 text-slate-800`
- **Hover:** `hover:bg-purple-50 hover:text-purple-700`

### **Icons Library:**
- **Lucide React** digunakan untuk semua icon
- Ukuran standar: `w-4 h-4` atau `w-5 h-5`

---

## 🔐 ROLE-BASED ACCESS

### **Route Protection:**
```javascript
// Student only
allowedRoles={['student']}

// Teacher only
allowedRoles={['teacher']}

// Admin only
allowedRoles={['admin']}

// All authenticated
allowedRoles={['student', 'teacher', 'admin']}
```

### **Auto Redirect:**
- Not authenticated → `/login`
- Wrong role → redirect ke dashboard sesuai role

---

## 📱 RESPONSIVE DESIGN

### **Sidebar:**
- **Desktop:** Fixed sidebar (256px width)
- **Mobile:** Collapsible sidebar (hamburger menu)
- **Tablet:** Responsive breakpoint at 768px

### **Content Area:**
- **Desktop:** Grid 3 columns (quiz cards)
- **Tablet:** Grid 2 columns
- **Mobile:** Grid 1 column (stack)

---

## 🚀 NAVIGATION FLOW

### **Student Journey:**
```
Login → Dashboard → Jelajahi Kuis → Quiz Detail → Start Quiz → Quiz Play → Result
                  ↓
                  Kelas Saya → Class Detail → Daftar Kuis Kelas → Quiz Detail
                  ↓
                  Riwayat Kuis → View Past Results
```

### **Teacher Journey:**
```
Login → Dashboard → Bank Soal → Create Question → Import Excel
                  ↓
                  Kuis Saya → Create Quiz → Publish
                  ↓
                  Lihat Hasil → Statistik Student
```

### **Admin Journey:**
```
Login → Dashboard → Kelola Pengguna → CRUD Users
                  ↓
                  Pengelolaan Kuis → CRUD Kuis (Global)
                  ↓
                  Pengelolaan Kelas → CRUD Kelas (Global)
```

---

## ✅ CHECKLIST IMPLEMENTASI

### **Student Menu:**
- [x] Dashboard
- [x] Jelajahi Kuis (Enhanced)
- [x] Kelas Saya
- [x] Class Detail Page
- [x] Riwayat Kuis
- [x] Profil Akun
- [x] Notifikasi

### **Teacher Menu:**
- [x] Dashboard
- [x] Bank Soal (dengan Excel Import)
- [x] Kelas Saya
- [x] Kuis Saya
- [x] Profil Akun
- [x] Notifikasi

### **Admin Menu:**
- [x] Dashboard
- [x] Kelola Pengguna
- [x] Pengelolaan Kuis (Backend CRUD ✅, UI 50%)
- [x] Pengelolaan Kelas (Backend CRUD ✅, UI 50%)
- [x] Notifikasi

---

## 📝 CATATAN PENGEMBANGAN

1. **Menu "Kuis Terdaftar" dihapus** karena redundan dengan "Jelajahi Kuis"
2. **"Jelajahi Kuis" diperkuat** dengan filter dan statistik
3. **Class Detail Page** baru untuk menampilkan kuis per kelas
4. **Notifikasi** terintegrasi di semua role
5. **Admin CRUD** backend sudah 100%, UI modals belum diimplementasikan

---

**Versi:** Revisi 4  
**Tanggal Update:** Desember 2024  
**Status:** ✅ Production Ready
