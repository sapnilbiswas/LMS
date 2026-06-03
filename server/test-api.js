const { PrismaClient } = require('@prisma/client');
const jwt = require('jsonwebtoken');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findFirst({ where: { role: 'USER' } });
  
  const token = jwt.sign({ userId: user.id }, process.env.JWT_ACCESS_SECRET, { expiresIn: '1h' });
  
  const res = await fetch('http://localhost:4000/contests?page=1', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const json = await res.json();
  const s3 = json.data.find(c => c.title === 's3');
  console.log("Total received:", json.data.length);
  console.log("s3 found?", s3 ? "YES" : "NO");
  if(s3) console.log("s3 status:", s3.status);
  
  const allGlobal = json.data.filter(c => c.isGlobal);
  console.log("Global contests count:", allGlobal.length);
}
main().catch(console.error).finally(() => prisma.$disconnect());
