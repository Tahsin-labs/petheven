import 'dotenv/config';
import { env } from '../src/config/env.js';
import { prisma } from '../src/lib/prisma.js';
import { hashPassword } from '../src/utils/password.js';
import { slugify } from '../src/utils/slugify.js';

const DEFAULT_CATEGORIES = [
  'Pet Food',
  'Toys & Accessories',
  'Grooming & Care',
  'Beds & Crates',
  'Health & Wellness',
];

async function main() {
  if (!env.ADMIN_PASSWORD) {
    throw new Error('ADMIN_PASSWORD must be set in .env before running seed');
  }

  const passwordHash = await hashPassword(env.ADMIN_PASSWORD);

  await prisma.user.upsert({
    where: { email: env.ADMIN_EMAIL },
    update: {
      name: env.ADMIN_NAME,
      role: 'ADMIN',
    },
    create: {
      name: env.ADMIN_NAME,
      email: env.ADMIN_EMAIL,
      passwordHash,
      role: 'ADMIN',
    },
  });

  for (const name of DEFAULT_CATEGORIES) {
    const slug = slugify(name);
    await prisma.category.upsert({
      where: { slug },
      update: { name },
      create: { name, slug },
    });
  }

  console.log('Seed completed: admin user and default categories ready');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
