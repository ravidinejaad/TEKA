import { query } from './src/database/connection.js';
import fs from 'fs';

async function runMigration() {
  try {
    console.log('Running migration: add_violation_flag...');
    
    const sql = fs.readFileSync('./migrations/add_violation_flag.sql', 'utf8');
    await query(sql);
    
    console.log('✅ Migration completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
}

runMigration();
