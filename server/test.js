const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.leetCodeProfile.findMany({
  where: { username: { contains: 'cool', mode: 'insensitive' } },
  include: { user: true }
}).then(c => console.log('Found Leetcode profiles:', JSON.stringify(c, null, 2))).catch(console.error).finally(() => p.$disconnect());
