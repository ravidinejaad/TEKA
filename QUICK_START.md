# 🚀 Quick Start - Fix Authorization Error

## ⚡ 3 Simple Steps

### Step 1: Start Backend & Frontend
```bash
# Terminal 1 - Backend
cd Backend
npm start

# Terminal 2 - Frontend  
cd Frontend
npm run dev
```

### Step 2: Login as Admin
1. Open browser: http://localhost:5173
2. Click "Login"
3. Use these credentials:
   ```
   Email: admin@teka.test
   Password: admin123
   ```
4. Click Login button

### Step 3: Open Debug Page
1. After login, navigate to: http://localhost:5173/debug
2. You will see:
   - ✅ User info
   - ✅ Token info
   - ✅ Decoded JWT token
   - ✅ Test button

3. Click the **"Test GET /api/admin/users"** button

---

## ✅ Expected Result (Success)

If everything works, you should see:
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
    },
    ...more users...
  ]
}
```

**Then**: Authorization is working! You can now access:
- Admin → Kelola Pengguna (http://localhost:5173/admin/users)
- Admin → Kategori (http://localhost:5173/admin/categories)

---

## ❌ Still Getting Error?

If you see:
```json
{
  "success": false,
  "message": "Anda tidak memiliki akses ke resource ini"
}
```

**Follow the detailed guide**: Read `STEP_BY_STEP_DEBUG.md`

---

## 🔧 Quick Fixes

### Reset Admin Password
```bash
cd Backend
node scripts/resetAdminPassword.js
```

### Check Admin Exists
```bash
cd Backend
node scripts/checkAdminUser.js
```

### Clear Browser Cache
1. Press `Ctrl + Shift + Delete`
2. Clear "Cached images and files"
3. Close all browser tabs
4. Try login again

---

## 📸 What to Check in Debug Page

| Item | Expected | If Wrong |
|------|----------|----------|
| **Role** | `admin` | Login with admin@teka.test |
| **Token** | Long string (200+ chars) | Try login again |
| **Expires** | Future date | Logout and login again |
| **Test Button** | Returns user list | Check STEP_BY_STEP_DEBUG.md |

---

## 🎯 Screenshots Needed (If Still Error)

Please share screenshots of:
1. Debug page (entire page)
2. Browser console (F12 > Console tab)
3. Network tab (F12 > Network tab, click failed request)

---

## 📞 Support Files

- `STEP_BY_STEP_DEBUG.md` - Detailed debugging guide
- `DEBUG_AUTH.md` - Quick checklist
- `TROUBLESHOOTING_GUIDE.md` - Common issues & solutions
- `API_FIX_GUIDE.md` - API documentation

---

## 💡 Tips

- Use Chrome or Firefox (latest version)
- Try Incognito/Private mode if issues persist
- Make sure both backend and frontend are running
- Check backend terminal for errors
- Check frontend console for errors

---

🎉 **Good luck! The admin user is confirmed in database, password is reset, and debugging tools are ready.**
