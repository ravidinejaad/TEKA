import { query, queryOne } from '../src/database/connection.js';
import { hashPassword } from '../src/utils/password.js';

async function resetAdminPassword() {
  try {
    console.log('🔧 Resetting Admin Password...\n');

    // Find admin user
    const admin = await queryOne(
      'SELECT id_user, email, nama FROM users WHERE role = ? LIMIT 1',
      ['admin']
    );

    if (!admin) {
      console.log('❌ No admin user found in database!');
      console.log('💡 Run: node scripts/checkAdminUser.js to create one\n');
      process.exit(1);
    }

    console.log('👑 Found Admin User:');
    console.log(`   ID: ${admin.id_user}`);
    console.log(`   Name: ${admin.nama}`);
    console.log(`   Email: ${admin.email}\n`);

    // Set new password
    const newPassword = 'admin123';
    const hashedPassword = await hashPassword(newPassword);

    // Update password
    await query(
      'UPDATE users SET password_hash = ? WHERE id_user = ?',
      [hashedPassword, admin.id_user]
    );

    console.log('✅ Password reset successfully!\n');
    console.log('📧 Login Credentials:');
    console.log('═══════════════════════════════════════');
    console.log(`   Email: ${admin.email}`);
    console.log(`   Password: ${newPassword}`);
    console.log('═══════════════════════════════════════\n');
    console.log('🔐 Please login with these credentials\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

resetAdminPassword();
