import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

async function main() {
  try {
    const user = await prisma.user.findUnique({ where: { email: 'kk@g.com' } });
    if (!user) throw new Error('User not found');
    
    const token = jwt.sign(
      { sub: user.id, role: user.role, collegeId: user.collegeId },
      process.env.JWT_SECRET || 'supersecret',
      { expiresIn: '15m' }
    );
    console.log('TOKEN=' + token);
  } catch (err: any) {
    console.error(err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
