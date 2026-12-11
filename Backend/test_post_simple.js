import http from 'http';

async function test() {
  try {
    // Login dulu
    const loginResp = await new Promise((resolve, reject) => {
      const req = http.request('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': 61 }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve(JSON.parse(data)));
      });
      req.on('error', reject);
      req.write('{"email":"user@teka.test","password":"admin123"}');
      req.end();
    });

    const token = loginResp.data.token;

    // Test POST ke /api/quiz-attempts
    const attemptResp = await new Promise((resolve, reject) => {
      const body = '{"id_kuis":3}';
      const req = http.request('http://localhost:5000/api/quiz-attempts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Content-Length': body.length
        }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(data) }));
      });
      req.on('error', reject);
      req.write(body);
      req.end();
    });

    console.log('Status:', attemptResp.status);
    console.log('Response:', JSON.stringify(attemptResp.data, null, 2));

  } catch (error) {
    console.error('Error:', error.message);
  }
}

test();
