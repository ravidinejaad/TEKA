import mysql from 'mysql2/promise.js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs/promises';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function migrateDatabase() {
  let connection;
  
  try {
    console.log('🚀 Memulai migrasi database ke XAMPP...\n');
    
    // Step 1: Connect to MySQL (without database)
    console.log('📡 Koneksi ke MySQL server...');
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306,
      multipleStatements: true
    });
    console.log('✅ Terhubung ke MySQL server\n');
    
    // Step 2: Read schema file
    console.log('📄 Membaca file schema.sql...');
    const schemaPath = join(__dirname, '..', 'src', 'database', 'schema.sql');
    const schema = await fs.readFile(schemaPath, 'utf8');
    console.log('✅ File schema.sql berhasil dibaca\n');
    
    // Step 3: Execute schema
    console.log('🔨 Mengeksekusi schema SQL...');
    const statements = schema
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      if (statement) {
        try {
          await connection.query(statement);
          
          // Log progress for important operations
          if (statement.includes('CREATE DATABASE')) {
            console.log('  ✓ Database dibuat');
          } else if (statement.includes('CREATE TABLE')) {
            const tableName = statement.match(/CREATE TABLE\s+(?:IF NOT EXISTS\s+)?(\w+)/i)?.[1];
            console.log(`  ✓ Tabel ${tableName} dibuat`);
          } else if (statement.includes('INSERT INTO')) {
            const tableName = statement.match(/INSERT INTO\s+(\w+)/i)?.[1];
            if (tableName && i === statements.findIndex(s => s.includes(`INSERT INTO ${tableName}`))) {
              console.log(`  ✓ Data seed untuk ${tableName} dimasukkan`);
            }
          }
        } catch (error) {
          if (!error.message.includes('already exists')) {
            console.error(`  ❌ Error pada statement: ${statement.substring(0, 50)}...`);
            console.error(`     ${error.message}`);
          }
        }
      }
    }
    
    console.log('\n✅ Schema SQL berhasil dieksekusi\n');
    
    // Step 4: Verify tables
    console.log('🔍 Memverifikasi tabel yang dibuat...');
    await connection.query(`USE ${process.env.DB_NAME || 'teka_db'}`);
    const [tables] = await connection.query('SHOW TABLES');
    
    console.log(`\n📊 Tabel yang berhasil dibuat (${tables.length}):`);
    tables.forEach((table, index) => {
      const tableName = Object.values(table)[0];
      console.log(`   ${index + 1}. ${tableName}`);
    });
    
    // Step 5: Check seed data
    console.log('\n👥 Memeriksa data awal...');
    const [users] = await connection.query('SELECT nama, email, role FROM users');
    console.log(`   ✓ ${users.length} user telah dibuat:`);
    users.forEach(user => {
      console.log(`     - ${user.nama} (${user.email}) - ${user.role}`);
    });
    
    const [categories] = await connection.query('SELECT nama_kategori FROM categories');
    console.log(`   ✓ ${categories.length} kategori telah dibuat`);
    
    const [questions] = await connection.query('SELECT COUNT(*) as count FROM questions');
    console.log(`   ✓ ${questions[0].count} soal telah dibuat`);
    
    console.log('\n' + '='.repeat(60));
    console.log('🎉 MIGRASI DATABASE BERHASIL!');
    console.log('='.repeat(60));
    console.log('\n📝 Informasi Login Default:');
    console.log('   Admin:   admin@teka.test / Password123');
    console.log('   Teacher: teacher@teka.test / Password123');
    console.log('   Student: user@teka.test / Password123');
    console.log('\n💡 Database teka_db siap digunakan di XAMPP!\n');
    
  } catch (error) {
    console.error('\n❌ ERROR MIGRASI:');
    console.error(error);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Koneksi database ditutup');
    }
  }
}

// Run migration
migrateDatabase();
