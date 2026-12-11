import http from 'http';

async function testClassQuizzes() {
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
    console.log('✅ Login successful\n');

    // 2. Get quizzes for class 4 (Kelas IPA 1)
    const classResp = await new Promise((resolve, reject) => {
      const req = http.request('http://localhost:5000/api/quizzes/classes/4', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, data });
      });
      req.on('error', reject);
      req.end();
    });

    const classData = JSON.parse(classResp.data);
    console.log('Response status:', classResp.status);
    console.log('Total quizzes:', classData.data.pagination.total);
    console.log('\nQuizzes in Kelas IPA 1:');
    classData.data.quizzes.forEach(q => {
      console.log(`- ${q.judul}: ${q.total_soal} soal`);
    });

  } catch (error) {
    console.error('Error:', error.message);
  }
}

testClassQuizzes();
