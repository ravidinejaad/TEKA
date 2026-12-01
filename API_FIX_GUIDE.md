# API Integration Fix Guide

## Problems Found & Fixed

### 1. ❌ FIXED: Admin API Endpoint Mismatch
**Problem**: Frontend was calling `/users/all` but backend route is `/admin/users`

**Locations Fixed**:
- `Frontend/src/utils/api.js` - Updated `adminAPI.getAllUsers()` to use `/admin/users` instead of `/users/all`
- `Frontend/src/pages/admin/AdminUsersPage.jsx` - Updated to use `adminAPI.getAllUsers()`
- `Frontend/src/pages/admin/AdminCategoriesPage.jsx` - Updated to use `adminAPI.getAllCategories()` and `adminAPI.createCategory()`

### 2. ❌ FIXED: Missing API Helpers for Teacher
**Problem**: No `teacherAPI` exports in `api.js`

**Solution Added**:
- Added `teacherAPI` with methods:
  - `getStats()` - GET `/teacher/stats`
  - `getClasses()` - GET `/teacher/classes`
  - `createClass()` - POST `/teacher/classes`
  - `deleteClass()` - DELETE `/teacher/classes/:id`
  - `getQuizzes()` - GET `/teacher/quizzes`
  - `createQuiz()` - POST `/teacher/quizzes`
  - `deleteQuiz()` - DELETE `/teacher/quizzes/:id`

### 3. ⚠️ Authorization Issue
**Problem**: Getting "Anda tidak memiliki akses ke resource ini" error when accessing admin endpoints

**Root Cause**: 
- Check that admin user role in database is exactly `'admin'` (not capitalized, not 'administrator')
- Verify token is being sent in Authorization header

**Debug Steps**:
1. Login and check browser console: `localStorage.getItem('token')`
2. Decode JWT at jwt.io to verify role field
3. Ensure role matches exactly: `'admin'`, `'teacher'`, or `'student'`

### 4. Backend Routes Overview

```
Admin Routes (/api/admin/)
├── GET  /analytics          → getSystemAnalytics
├── GET  /dashboard          → getDashboardSummary
├── GET  /teachers/rankings  → getTeacherRankings
├── GET  /students/activity  → getStudentActivity
├── GET  /health             → getSystemHealth
├── GET  /users              → getAllUsers
├── DELETE /users/:id        → deleteUser
├── GET  /categories         → getAllCategories
├── POST /categories         → createCategory
└── DELETE /categories/:id   → deleteCategory

Teacher Routes (/api/teacher/)
├── GET  /stats              → getTeacherStats
├── GET  /classes            → getTeacherClasses
├── POST /classes            → createClass
├── DELETE /classes/:id      → deleteClass
├── GET  /quizzes            → getTeacherQuizzes
├── POST /quizzes            → createQuiz
└── DELETE /quizzes/:id      → deleteQuiz

Class Routes (/api/classes/)
├── GET  /                   → getUserClasses (teacher: own classes, student: joined classes)
├── POST /                   → createClass (teacher only)
├── GET  /:id                → getClassDetail
├── PUT  /:id                → updateClass (teacher only)
├── DELETE /:id              → deleteClass (teacher only)
├── POST /join               → joinClass (student only)
├── GET  /:id/members        → getClassMembers (teacher only)
└── DELETE /:id/members/:memberId → removeClassMember (teacher only)
```

## Testing Endpoints

### Admin Authentication Test
```bash
# 1. Login as admin
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"password123"}'

# 2. Get all users (requires admin token)
curl -X GET http://localhost:5000/api/admin/users \
  -H "Authorization: Bearer <TOKEN_FROM_LOGIN>"

# Expected Response:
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

## Common Errors & Solutions

### Error: "Anda tidak memiliki akses ke resource ini"
**Causes**:
1. User role doesn't match required role
2. Token not being sent properly
3. Authorization header format incorrect (should be: `Bearer <TOKEN>`)
4. Role in JWT token doesn't match database

**Solution**:
- Check `req.user.role` in backend matches expected role
- Verify Authorization header is `Bearer <token>` (with space)
- Ensure role in database is exactly one of: `admin`, `teacher`, `student`

### Error: "Cannot GET /admin/users"
**Causes**:
- Route not registered in backend
- Middleware order issue
- Typo in endpoint URL

**Solution**:
- Check `src/index.js` has `app.use('/api/admin', adminRoutes);`
- Verify route exists in `src/routes/adminRoutes.js`
- Double-check URL path and method (GET vs POST, etc)

### Error: Response has nested "data.data"
**Causes**:
- API response interceptor wrapping response twice

**Solution**:
- API interceptor returns `response.data` automatically
- In frontend, use `response.data` directly, not `response.data.data`
- For destructuring: `const { data } = response;`

## Files That Need Attention

### Frontend
- ✅ `src/utils/api.js` - API endpoints (FIXED)
- ✅ `src/pages/admin/AdminUsersPage.jsx` - User management (FIXED)
- ✅ `src/pages/admin/AdminCategoriesPage.jsx` - Category management (FIXED)
- ⚠️ `src/pages/teacher/TeacherDashboard.jsx` - Needs to call teacherAPI.getStats()
- ⚠️ `src/pages/teacher/TeacherClassesPage.jsx` - Needs to call teacherAPI.getClasses()
- ⚠️ `src/pages/teacher/TeacherQuizzesPage.jsx` - Needs to call teacherAPI.getQuizzes()

### Backend
- ✅ `src/routes/adminRoutes.js` - All admin routes with authorization
- ✅ `src/routes/teacherRoutes.js` - All teacher routes with authorization
- ✅ `src/middleware/auth.js` - Authorization middleware
- ✅ `src/controllers/adminController.js` - Admin logic
- ✅ `src/controllers/teacherController.js` - Teacher logic

## Next Steps

1. Verify admin user has role = 'admin' in database
2. Test login and check JWT token role field
3. Update Teacher pages to use teacherAPI
4. Test all admin CRUD operations
5. Test all teacher CRUD operations
6. Verify student can't access admin/teacher endpoints
