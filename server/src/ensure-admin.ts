import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.DEFAULT_ADMIN_EMAIL || 'admin@test.com';
  const password = process.env.DEFAULT_ADMIN_PASSWORD || 'adminsecret3666';
  
  let admin = await prisma.user.findUnique({ where: { email } });
  
  if (!admin) {
    const passwordHash = await bcrypt.hash(password, 10);

    admin = await prisma.user.create({
      data: {
        id: 'dummy-admin-id',
        email,
        passwordHash,
        name: 'System Admin',
        role: 'ADMIN',
        collegeId: 'dummy-college-id'
      }
    });
    console.log(`Created admin user: ${email}`);
  } else {
    console.log(`Admin user already exists: ${email}`);
  }
}

main().finally(() => prisma.$disconnect());
