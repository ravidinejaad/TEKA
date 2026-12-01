# Step-by-Step Debug untuk Authorization Error

## ✅ Database Check - DONE
Admin user sudah ada di database:
- Email: `admin@teka.test`
- Role: `admin` ✓ (lowercase, correct format)

---

## 🔧 Step-by-Step Manual Testing

### Step 1: Start Backend
```bash
cd Backend
npm start
```
Server harus running di http://localhost:5000

### Step 2: Start Frontend
```bash
cd Frontend
npm run dev
```
Frontend harus running di http://localhost:5173

### Step 3: Login Sebagai Admin
1. Buka browser ke http://localhost:5173
2. Klik Login
3. Gunakan credentials:
   - Email: `admin@teka.test`
   - Password: (password yang di-set waktu create admin)
4. Klik Login

### Step 4: Check Debug Page
1. Setelah login, buka: http://localhost:5173/debug
2. Lihat informasi yang ditampilkan:
   - **User from Context**: Harus ada field `role: "admin"`
   - **Token from LocalStorage**: Harus ada token panjang
   - **Decoded JWT Token**: 
     - Role harus: `admin` ✓
     - Email harus: `admin@teka.test` ✓
     - Expires harus belum lewat ✓

### Step 5: Test Admin Endpoint
Di Debug page, klik button **"Test GET /api/admin/users"**

**Expected Result (Success)**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Admin Teka",
      "email": "admin@teka.test",
      "role": "admin",
      ...
    }
  ]
}
```

**If Still Error**:
```json
{
  "success": false,
  "message": "Anda tidak memiliki akses ke resource ini"
}
```

---

## 🔍 Debugging Based on Error Location

### Scenario A: Token Tidak Ada di LocalStorage
**Problem**: Debug page shows "No token found"

**Solution**:
1. Clear browser cache (Ctrl+Shift+Delete)
2. Logout
3. Login again
4. Check if token is stored

### Scenario B: Role Bukan "admin"
**Problem**: Decoded token shows `role: "student"` atau `role: "teacher"`

**Solution**:
Anda login dengan user yang salah. Login dengan:
- Email: `admin@teka.test`
- Password: (tanyakan password atau reset di database)

### Scenario C: Token Expired
**Problem**: Decoded token shows expired date in the past

**Solution**:
1. Logout
2. Login again (akan dapat token baru)

### Scenario D: Authorization Header Tidak Terkirim
**Problem**: Network tab tidak menunjukkan `Authorization: Bearer ...`

**Solution**:
1. Check `Frontend/src/utils/api.js` - interceptor harus add token
2. Restart frontend dev server

### Scenario E: Backend Tidak Menerima Token dengan Benar
**Problem**: Token terkirim tapi backend return 403

**Solution**: Check backend logs untuk error message

---

## 🧪 Test dengan cURL (Manual Testing)

### Get Token First
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@teka.test","password":"YOUR_PASSWORD"}'
```

Response akan berisi token. Copy token-nya.

### Test Admin Endpoint
```bash
curl -X GET http://localhost:5000/api/admin/users \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json"
```

**Expected**: List of users
**If 403**: Problem ada di backend authorization logic

---

## 🛠️ Fix Common Issues

### Issue 1: Password Tidak Tahu
Run this script untuk reset password admin:
```bash
cd Backend
node scripts/resetAdminPassword.js
```

### Issue 2: Browser Cache Issue
1. Open DevTools (F12)
2. Right click on Refresh button
3. Select "Empty Cache and Hard Reload"
4. Try login again

### Issue 3: CORS Error
Check backend console untuk error. Jika ada CORS error:
1. Check `Backend/.env` - `CORS_ORIGIN` harus `http://localhost:5173`
2. Restart backend

### Issue 4: Multiple Tabs Open
Tutup semua tab browser yang buka aplikasi, buka tab baru.

---

## 📸 Screenshots to Check

### Browser DevTools - Console Tab
```javascript
localStorage.getItem('token')  // Should return long string
JSON.parse(localStorage.getItem('user'))  // Should have role: "admin"
```

### Browser DevTools - Network Tab
1. Click on any failed request (red)
2. Check Headers tab
3. Look for: `Authorization: Bearer eyJhbG...` (should be there)
4. Look at Response tab for error message

### Browser DevTools - Application Tab
1. Go to Application > Local Storage > http://localhost:5173
2. Should see keys: `token`, `user`, maybe `refreshToken`
3. Check values are not empty

---

## 🎯 Quick Checklist

Before reporting issue, verify:
- [ ] Backend is running (http://localhost:5000/health should return JSON)
- [ ] Frontend is running (http://localhost:5173 loads)
- [ ] Admin user exists in database (`admin@teka.test`)
- [ ] Can login successfully (redirects to dashboard)
- [ ] Token is stored in localStorage
- [ ] Token contains `role: "admin"`
- [ ] Token is not expired
- [ ] Debug page shows all info correctly
- [ ] Browser console shows no errors
- [ ] Network tab shows Authorization header

---

## 🚨 If Still Not Working

1. **Take screenshots** of:
   - Debug page (http://localhost:5173/debug)
   - Browser console (F12 > Console)
   - Network tab showing failed request
   - Backend terminal output

2. **Check exact error**:
   - What page are you accessing? (URL)
   - What is the exact error message?
   - What does Network tab show?

3. **Try different browser**:
   - Chrome vs Firefox vs Edge
   - Incognito/Private mode

4. **Restart everything**:
   ```bash
   # Stop both backend and frontend (Ctrl+C)
   # Clear node_modules if needed
   cd Backend && npm install
   cd ../Frontend && npm install
   # Start backend
   cd Backend && npm start
   # Start frontend (in new terminal)
   cd Frontend && npm run dev
   ```

---

## 📞 Next Steps

Access http://localhost:5173/debug after login and share:
1. Screenshot of the entire debug page
2. What happens when you click "Test GET /api/admin/users"
3. Any error messages in browser console

This will help identify the exact problem!
