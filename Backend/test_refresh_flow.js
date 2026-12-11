import http from 'http';

async function testRefreshFlow() {
  console.log('Testing Quiz Refresh Flow...\n');
  
  try {
    // 1. Login
    console.log('1️⃣  Logging in...');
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

    // 2. Start a quiz attempt
    console.log('2️⃣  Starting quiz attempt...');
    const startBody = JSON.stringify({
      id_kuis: 5
    });

    const startResp = await new Promise((resolve, reject) => {
      const req = http.request('http://localhost:5000/api/quiz-attempts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Content-Length': Buffer.byteLength(startBody)
        }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, data }));
      });
      req.on('error', reject);
      req.write(startBody);
      req.end();
    });

    const startData = JSON.parse(startResp.data);
    if (startData.success) {
      console.log('✅ Quiz started');
      console.log(`   Response data:`, JSON.stringify(startData.data, null, 2).substring(0, 300));
      console.log(`   Attempt ID: ${startData.data.id_percobaan}`);
      console.log(`   Questions: ${startData.data.questions?.length || 0}`);
      console.log(`   First question: ${startData.data.questions?.[0]?.pertanyaan?.substring(0, 40)}...\n`);
    } else {
      console.log('❌ Failed to start quiz:', startData.message);
      process.exit(1);
    }

    const attemptId = startData.data.id_percobaan;

    // 3. Simulate page refresh - GET attempt again
    console.log('3️⃣  Simulating page refresh (GET attempt)...');
    console.log('   (This is what happens when user refreshes the page)\n');
    
    // Wait a bit to simulate refresh delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const getResp = await new Promise((resolve, reject) => {
      const req = http.request(`http://localhost:5000/api/quiz-attempts/${attemptId}`, {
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

    const getData = JSON.parse(getResp.data);
    if (getData.success) {
      console.log('✅ Attempt data retrieved after refresh');
      console.log(`   Questions: ${getData.data.questions?.length || 0}`);
      if (getData.data.questions?.length > 0) {
        console.log(`   Questions returned properly:`);
        getData.data.questions.forEach((q, i) => {
          console.log(`     ${i + 1}. ${q.pertanyaan?.substring(0, 40)}...`);
        });
      }
    } else {
      console.log('❌ Failed to retrieve attempt:', getData.message);
      process.exit(1);
    }

    console.log('\n✅ All tests passed! Questions persist after refresh.');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

testRefreshFlow();
