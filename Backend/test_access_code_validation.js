/**
 * Test Script: Access Code & Retake Prevention Validation
 * 
 * This script tests the new access code validation and retake prevention logic
 */

const axios = require('axios');

const API_BASE = 'http://localhost:5000/api';

// Test credentials
const STUDENT_EMAIL = 'student@example.com';
const STUDENT_PASSWORD = 'password';

let token = '';
let quizId = null;

// Test Cases
async function testAccessCodeValidation() {
  console.log('\n========================================');
  console.log('TEST: ACCESS CODE VALIDATION');
  console.log('========================================\n');

  try {
    // Login as student
    console.log('1. Logging in as student...');
    const loginRes = await axios.post(`${API_BASE}/auth/login`, {
      email: STUDENT_EMAIL,
      password: STUDENT_PASSWORD
    });
    token = loginRes.data.data.token;
    console.log('✓ Login successful\n');

    // Get a quiz that requires access code
    console.log('2. Finding quiz with access code requirement...');
    const quizzesRes = await axios.get(`${API_BASE}/quizzes`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    const quizWithCode = quizzesRes.data.data.find(q => q.memerlukan_kode === true);
    if (!quizWithCode) {
      console.log('⚠ No quiz with access code found. Please create one first.');
      return;
    }
    
    quizId = quizWithCode.id_kuis;
    console.log(`✓ Found quiz: ${quizWithCode.judul} (ID: ${quizId})`);
    console.log(`  Access code required: ${quizWithCode.memerlukan_kode}`);
    console.log(`  Can retry: ${quizWithCode.bisa_coba_ulang}\n`);

    // Test 1: Start quiz WITHOUT access code (should fail)
    console.log('3. Test: Starting quiz WITHOUT access code...');
    try {
      await axios.post(`${API_BASE}/quiz-attempts`, {
        id_kuis: quizId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('✗ FAILED: Should have returned error');
    } catch (error) {
      if (error.response?.status === 400) {
        console.log(`✓ Correctly blocked: ${error.response.data.message}\n`);
      } else {
        console.log(`✗ Unexpected error: ${error.response?.data?.message || error.message}\n`);
      }
    }

    // Test 2: Start quiz WITH WRONG access code (should fail)
    console.log('4. Test: Starting quiz with WRONG access code...');
    try {
      await axios.post(`${API_BASE}/quiz-attempts`, {
        id_kuis: quizId,
        kode_akses: 'WRONGCODE123'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('✗ FAILED: Should have returned error');
    } catch (error) {
      if (error.response?.status === 403) {
        console.log(`✓ Correctly blocked: ${error.response.data.message}\n`);
      } else {
        console.log(`✗ Unexpected error: ${error.response?.data?.message || error.message}\n`);
      }
    }

    // Test 3: Get the actual access code from database (or use known code)
    console.log('5. For next test, you need to provide the CORRECT access code.');
    console.log('   Check database: SELECT kode_akses FROM quizzes WHERE id_kuis = ?');
    console.log('   Or create a quiz with known access code (e.g., "TEST123")\n');

    console.log('========================================');
    console.log('ACCESS CODE TESTS COMPLETED');
    console.log('========================================\n');

  } catch (error) {
    console.error('Test failed:', error.response?.data || error.message);
  }
}

async function testRetakePrevention() {
  console.log('\n========================================');
  console.log('TEST: RETAKE PREVENTION');
  console.log('========================================\n');

  try {
    // Login as student
    console.log('1. Logging in as student...');
    const loginRes = await axios.post(`${API_BASE}/auth/login`, {
      email: STUDENT_EMAIL,
      password: STUDENT_PASSWORD
    });
    token = loginRes.data.data.token;
    console.log('✓ Login successful\n');

    // Get quiz that doesn't allow retake
    console.log('2. Finding quiz that does NOT allow retake...');
    const quizzesRes = await axios.get(`${API_BASE}/quizzes`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    const noRetakeQuiz = quizzesRes.data.data.find(q => q.bisa_coba_ulang === false);
    if (!noRetakeQuiz) {
      console.log('⚠ No quiz with retake disabled found. Please create one first.');
      return;
    }
    
    quizId = noRetakeQuiz.id_kuis;
    console.log(`✓ Found quiz: ${noRetakeQuiz.judul} (ID: ${quizId})`);
    console.log(`  Can retry: ${noRetakeQuiz.bisa_coba_ulang}\n`);

    // Check if user has completed attempts
    console.log('3. Checking user attempts for this quiz...');
    try {
      const attemptsRes = await axios.get(`${API_BASE}/quiz-attempts/quiz/${quizId}/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const attempts = attemptsRes.data.data || [];
      console.log(`  Total attempts: ${attempts.length}`);
      
      const completedAttempts = attempts.filter(a => a.status === 'submitted' || a.status === 'graded');
      console.log(`  Completed attempts: ${completedAttempts.length}\n`);
      
      if (completedAttempts.length > 0) {
        console.log('4. Test: Trying to start quiz again (should be blocked)...');
        try {
          await axios.post(`${API_BASE}/quiz-attempts`, {
            id_kuis: quizId
          }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          console.log('✗ FAILED: Should have been blocked');
        } catch (error) {
          if (error.response?.status === 400) {
            console.log(`✓ Correctly blocked: ${error.response.data.message}\n`);
          } else {
            console.log(`✗ Unexpected error: ${error.response?.data?.message || error.message}\n`);
          }
        }
      } else {
        console.log('⚠ User has no completed attempts yet.');
        console.log('  To test retake prevention:');
        console.log('  1. Complete this quiz first');
        console.log('  2. Run this test again\n');
      }
    } catch (error) {
      console.log(`✗ Failed to check attempts: ${error.response?.data?.message || error.message}\n`);
    }

    console.log('========================================');
    console.log('RETAKE PREVENTION TESTS COMPLETED');
    console.log('========================================\n');

  } catch (error) {
    console.error('Test failed:', error.response?.data || error.message);
  }
}

// Run tests
(async () => {
  console.log('\n╔════════════════════════════════════════╗');
  console.log('║  ACCESS CODE & RETAKE VALIDATION TEST  ║');
  console.log('╚════════════════════════════════════════╝');
  
  console.log('\nMake sure:');
  console.log('1. Backend server is running (npm start)');
  console.log('2. Database has test data');
  console.log('3. Student account exists: student@example.com / password');
  console.log('4. At least one quiz with memerlukan_kode=true exists');
  console.log('5. At least one quiz with bisa_coba_ulang=false exists\n');

  await testAccessCodeValidation();
  await testRetakePrevention();

  console.log('\n✅ All tests completed!\n');
})();
