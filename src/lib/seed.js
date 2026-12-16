import { getPool } from './db.js';
import { createUser } from './users.js';

async function seedDatabase() {
  try {
    console.log('Seeding database...');

    await getPool();

    const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.SEED_ADMIN_PASSWORD || '';
    if (!email || password.length < 12 || password.length > 1024) {
      throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (12–1024 characters) before seeding');
    }

    await createUser({
      username: 'admin',
      email,
      password,
      display_name: 'Admin User',
      access_level_id: 1,
    });

    console.log('Admin user created:');
    console.log(`  Email: ${email}`);
    console.log('Database seeded successfully.');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

seedDatabase();
