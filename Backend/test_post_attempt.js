import http from 'http';

async function testPostAttempt() {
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

    // 2. Start quiz attempt
    const attemptBody = JSON.stringify({
      id_kuis: 5
    });

    const attemptResp = await new Promise((resolve, reject) => {
      const req = http.request('http://localhost:5000/api/quiz-attempts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Content-Length': Buffer.byteLength(attemptBody)
        }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, data }));
      });
      req.on('error', reject);
      req.write(attemptBody);
      req.end();
    });

    console.log('Response:', attemptResp.status);
    console.log(JSON.parse(attemptResp.data));

  } catch (error) {
    console.error('Error:', error.message);
  }
}

testPostAttempt();
