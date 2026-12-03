# CRUD Operations by Role

## Admin Role

### Users Management
- **GET** `/api/admin/users` - List all users (search, filter by role)
- **DELETE** `/api/admin/users/:id` - Delete user

### Categories Management
- **GET** `/api/admin/categories` - List all categories (search)
- **POST** `/api/admin/categories` - Create new category
- **DELETE** `/api/admin/categories/:id` - Delete category

### Analytics & Monitoring
- **GET** `/api/admin/analytics` - Get system analytics
- **GET** `/api/admin/dashboard` - Get dashboard summary
- **GET** `/api/admin/teachers/rankings` - Get teacher rankings
- **GET** `/api/admin/students/activity` - Get student activity
- **GET** `/api/admin/health` - Get system health

---

## Teacher Role

### Classes Management
- **GET** `/api/teacher/classes` - Get teacher's own classes (search)
- **POST** `/api/teacher/classes` - Create new class (generates unique class code)
- **DELETE** `/api/teacher/classes/:id` - Delete teacher's own class
- **GET** `/api/classes/:id/members` - Get members of teacher's class (pagination)
- **DELETE** `/api/classes/:id/members/:memberId` - Remove student from teacher's class

### Quizzes Management
- **GET** `/api/teacher/quizzes` - Get teacher's own quizzes (search)
- **POST** `/api/teacher/quizzes` - Create new quiz in teacher's class
- **DELETE** `/api/teacher/quizzes/:id` - Delete teacher's own quiz

### Statistics
- **GET** `/api/teacher/stats` - Get teacher statistics

---

## Student Role

### Classes Management
- **GET** `/api/classes` - Get classes student is member of (pagination)
- **POST** `/api/classes/join` - Join class using class code
- **GET** `/api/classes/:id` - Get class details (only if member)

### Quizzes Management
- **GET** `/api/quizzes` - Get public/registered quizzes (pagination, search, filter)
- **GET** `/api/quizzes/:id` - Get quiz details (only if published and within time window)

### Quiz Attempts
- **POST** `/api/quiz-attempts` - Start new quiz attempt
- **PUT** `/api/quiz-attempts/:attemptId` - Submit quiz attempt
- **GET** `/api/quiz-attempts/:attemptId` - Get quiz attempt details
- **GET** `/api/quiz-attempts/:attemptId/results` - Get quiz results

### Profile
- **GET** `/api/users/profile` - Get own profile
- **PUT** `/api/users/profile` - Update own profile

---

## Role-Based Access Control (Authorization)

### Admin
- All admin-only endpoints protected with `authorize('admin')`
- Access to system-wide data and operations

### Teacher
- Teacher routes protected with `authorize('teacher', 'admin')`
- Can only manage own classes and quizzes
- Endpoints check ownership before allowing operations

### Student
- Student operations protected with `authorize('student')`
- Can only view/join classes
- Can only attempt published quizzes
- Cannot manage classes or create quizzes

---

## Security Rules

1. **Ownership Verification**: Teacher and student operations verify ownership before allowing modifications
2. **Role Authorization**: Each route has explicit role requirements
3. **Resource Isolation**: Students cannot see other students' attempts or classes
4. **Time-based Access**: Quizzes enforce time windows (waktu_mulai, waktu_selesai)
5. **Status Validation**: Only published quizzes can be attempted by students

---

## Middleware Stack

All routes use:
- `verifyToken` - Verify JWT authentication
- `authorize(roles...)` - Verify user role(s)
- Route-specific validation middleware

