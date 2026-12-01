import { query, queryOne } from '../src/database/connection.js';
import { hashPassword } from '../src/utils/password.js';

async function checkAndCreateAdmin() {
  try {
    console.log('🔍 Checking for admin users...\n');

    // Check all users
    const allUsers = await query('SELECT id_user, nama, email, role FROM users');
    
    console.log('📊 All Users in Database:');
    console.log('═══════════════════════════════════════════════════════════');
    allUsers.forEach(user => {
      const roleIndicator = user.role === 'admin' ? '👑' : user.role === 'teacher' ? '📚' : '👤';
      console.log(`${roleIndicator} ID: ${user.id_user} | Email: ${user.email} | Role: ${user.role} | Name: ${user.nama}`);
    });
    console.log('═══════════════════════════════════════════════════════════\n');

    // Check for admin
    const adminUsers = allUsers.filter(u => u.role === 'admin');
    
    if (adminUsers.length === 0) {
      console.log('⚠️  No admin user found! Creating one...\n');
      
      const hashedPassword = await hashPassword('admin123');
      
      const result = await query(
        'INSERT INTO users (nama, email, password_hash, role, status_aktif) VALUES (?, ?, ?, ?, ?)',
        ['Admin User', 'admin@teka.com', hashedPassword, 'admin', true]
      );
      
      console.log('✅ Admin user created successfully!');
      console.log('📧 Email: admin@teka.com');
      console.log('🔑 Password: admin123');
      console.log('👑 Role: admin\n');
    } else {
      console.log(`✅ Found ${adminUsers.length} admin user(s):`);
      adminUsers.forEach(admin => {
        console.log(`   📧 ${admin.email} (ID: ${admin.id_user})`);
      });
      console.log('');
    }

    // Check for wrong role formats
    const wrongRoles = allUsers.filter(u => !['admin', 'teacher', 'student'].includes(u.role));
    if (wrongRoles.length > 0) {
      console.log('⚠️  WARNING: Found users with invalid roles:');
      wrongRoles.forEach(user => {
        console.log(`   ❌ ${user.email} has role: "${user.role}" (should be: admin, teacher, or student)`);
      });
      console.log('');
    }

    // Show role distribution
    console.log('📊 Role Distribution:');
    const adminCount = allUsers.filter(u => u.role === 'admin').length;
    const teacherCount = allUsers.filter(u => u.role === 'teacher').length;
    const studentCount = allUsers.filter(u => u.role === 'student').length;
    console.log(`   👑 Admin: ${adminCount}`);
    console.log(`   📚 Teacher: ${teacherCount}`);
    console.log(`   👤 Student: ${studentCount}`);
    console.log('');

    console.log('✨ Done!\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkAndCreateAdmin();
