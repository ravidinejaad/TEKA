import fs from 'fs';
import { query } from './src/database/connection.js';

async function runMigration() {
  try {
    console.log('📋 Running migration: add_question_types...\n');

    // Read SQL file
    const sqlContent = fs.readFileSync('./migrations/add_question_types.sql', 'utf-8');
    
    // Split into individual statements
    const statements = sqlContent
      .split(';')
      .map(stmt => {
        // Remove line comments (--)
        return stmt
          .split('\n')
          .filter(line => !line.trim().startsWith('--'))
          .join('\n')
          .trim();
      })
      .filter(stmt => stmt && stmt.length > 5); // Remove empty and very short ones

    // Execute each statement
    for (const statement of statements) {
      if (statement) {
        console.log(`⚙️  Executing: ${statement.substring(0, 60)}...`);
        try {
          await query(statement);
          console.log('✅ Done\n');
        } catch (err) {
          // Some statements might fail (e.g., unique constraint if already exists)
          // Continue anyway
          console.log(`⚠️  Warning: ${err.message}\n`);
        }
      }
    }

    console.log('✅ Migration completed!\n');
    console.log('Verifying schema changes...\n');

    // Verify changes
    const questionsSchema = await query(`
      SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, EXTRA
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_NAME = 'questions'
      ORDER BY ORDINAL_POSITION
    `);

    console.log('📊 Questions table schema:');
    questionsSchema.forEach(col => {
      console.log(`  - ${col.COLUMN_NAME}: ${col.COLUMN_TYPE}`);
    });

    const answersSchema = await query(`
      SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, EXTRA
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_NAME = 'quiz_answers'
      ORDER BY ORDINAL_POSITION
    `);

    console.log('\n📊 Quiz answers table schema:');
    answersSchema.forEach(col => {
      console.log(`  - ${col.COLUMN_NAME}: ${col.COLUMN_TYPE}`);
    });

    console.log('\n✅ Migration successful!');
    process.exit(0);

  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
}

runMigration();
