import { queryOne } from './src/database/connection.js';

async function check() {
  try {
    const attempt = await queryOne(
      'SELECT id_percobaan, id_kuis, id_user, status FROM quiz_attempts WHERE id_percobaan = 8',
      []
    );
    console.log('Attempt 8:', attempt);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

check();
