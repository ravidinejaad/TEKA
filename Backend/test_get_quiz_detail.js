import http from 'http';

async function testGetQuizDetail() {
  try {
    // 1. Login
    const loginBody = JSON.stringify({
      email: 'user@teka.test',
      password: 'admin123'
    });

    const loginResp = await new Promise((resolve, reject) => {
      const req = http.request('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(loginBody)
        }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve(data));
      });
      req.on('error', reject);
      req.write(loginBody);
      req.end();
    });

    const loginData = JSON.parse(loginResp);
    const token = loginData.data.token;
    console.log('✅ Login berhasil');

    // 2. Get quiz detail
    const detailResp = await new Promise((resolve, reject) => {
      const req = http.request('http://localhost:5000/api/quizzes/3', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, data }));
      });
      req.on('error', reject);
      req.end();
    });

    console.log('Response status:', detailResp.status);
    console.log('Response:');
    console.log(JSON.stringify(JSON.parse(detailResp.data), null, 2));

  } catch (error) {
    console.error('Error:', error.message);
  }
}

testGetQuizDetail();
