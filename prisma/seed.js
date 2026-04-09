import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const db = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create or update admin user
  const adminPassword = await bcrypt.hash('password', 12);

  const admin = await db.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'Administrator',
      email: 'admin@example.com',
      password: adminPassword,
      isEmailVerified: true,
    },
  });

  console.log(`Admin user seeded: ${admin.email} (id: ${admin.id})`);
  console.log('Password: password');
}

main()
  .catch((err) => {
    console.error('Seeding Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
