import { changePassword, getUserByEmail } from './src/lib/users.js';
import { deleteAllUserSessions } from './src/lib/sessions.js';
import { invalidateLoginChallenges } from './src/lib/login-verification.js';

async function resetAdminPassword() {
  try {
    const email = process.env.RESET_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.RESET_ADMIN_PASSWORD || '';
    if (!email || password.length < 12 || password.length > 1024) throw new Error('Set RESET_ADMIN_EMAIL and RESET_ADMIN_PASSWORD (12–1024 characters)');
    const user = await getUserByEmail(email);
    if (!user) {
      console.error('Admin user not found');
      process.exit(1);
    }

    console.log('🔄 Resetting admin password...');
    await changePassword(user.id, password);
    await invalidateLoginChallenges(user.id);
    await deleteAllUserSessions(user.id);
    console.log('✅ Password reset successfully!');
    console.log(`   Email: ${email}`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

resetAdminPassword();
