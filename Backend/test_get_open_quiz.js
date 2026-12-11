import http from 'http';

async function testGetOpenQuiz() {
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
    console.log('✅ Login berhasil\n');

    // 2. Get open quizzes
    const openResp = await new Promise((resolve, reject) => {
      const req = http.request('http://localhost:5000/api/quizzes/open', {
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

    const openData = JSON.parse(openResp.data);
    console.log('Response status:', openResp.status);
    console.log('Total quizzes:', openData.data.pagination.total);
    console.log('\nQuizzes:');
    openData.data.quizzes.forEach(q => {
      console.log(`- ID: ${q.id_kuis}, Judul: ${q.judul}, Total Soal: ${q.total_soal}, Status: ${q.status_kuis}, Bisa dikerjakan: ${q.bisa_dikerjakan}`);
    });

  } catch (error) {
    console.error('Error:', error.message);
  }
}

testGetOpenQuiz();
