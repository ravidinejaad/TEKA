import http from 'http';

async function testQuestionsPersist() {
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

    // 2. Get the latest attempt
    const getAttemptResp = await new Promise((resolve, reject) => {
      const req = http.request('http://localhost:5000/api/quiz-attempts/8', {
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

    const attemptResp = JSON.parse(getAttemptResp.data);
    console.log('Response status:', getAttemptResp.status);
    
    if (attemptResp.success) {
      console.log('✅ Attempt data retrieved');
      console.log('   Questions count:', attemptResp.data.questions?.length || 0);
      if (attemptResp.data.questions?.length > 0) {
        console.log('   First question:', attemptResp.data.questions[0].pertanyaan?.substring(0, 50) + '...');
      }
    } else {
      console.log('❌ Failed to retrieve attempt:', attemptResp.message);
    }

  } catch (error) {
    console.error('Error:', error.message);
  }
}

testQuestionsPersist();
