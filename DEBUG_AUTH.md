# Debug Authorization Step-by-Step

## Step 1: Check Token in Browser

1. Open browser DevTools (F12)
2. Go to Console tab
3. Run this command:
```javascript
console.log('Token:', localStorage.getItem('token'));
console.log('User:', JSON.parse(localStorage.getItem('user') || '{}'));
```

4. Copy the token value
5. Go to https://jwt.io
6. Paste the token
7. Check the payload - should have:
   - `id_user`
   - `email`
   - `role` (must be 'admin', 'teacher', or 'student')

## Step 2: Check Network Request

1. Open DevTools (F12)
2. Go to Network tab
3. Try to access admin page
4. Find the failed request (red)
5. Click on it
6. Go to Headers tab
7. Check:
   - Request Headers should have: `Authorization: Bearer <token>`
   - Request URL should be correct (e.g., `/api/admin/users`)

## Step 3: Check Backend Response

If Authorization header is correct but still getting 403, check backend logs.

## Step 4: Test with Curl

Replace YOUR_TOKEN with actual token from localStorage:

```bash
curl -X GET http://localhost:5000/api/admin/users \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

## Common Issues:

1. **Token expired** - Try login again
2. **Wrong role** - User role is not 'admin' in database
3. **Token not sent** - Check Authorization header
4. **Wrong endpoint** - Check URL path is correct
