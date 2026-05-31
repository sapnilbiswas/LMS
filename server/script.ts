import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const contest = await prisma.contest.findFirst({
    where: { title: 'test-4' },
    include: {
      classroom: true
    }
  });

  console.log('Contest test-4:');
  console.log(JSON.stringify(contest, null, 2));

  const student = await prisma.user.findFirst({
    where: { email: { contains: 'shahid' } } // Assuming the student has 'shahid' in email based on the name "mohmmad shahid"
  });

  if (!student) {
    const allStudents = await prisma.user.findMany();
    console.log('All students:', allStudents.map(s => ({ id: s.id, email: s.email, name: s.name, collegeId: s.collegeId })));
  } else {
    console.log('\nStudent:');
    console.log(JSON.stringify(student, null, 2));
  }
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
