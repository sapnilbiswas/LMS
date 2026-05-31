const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const dummyIds = [
    "cmpreeefn000a59m22lsilbw9",
    "cmpreeenu000c59m2x5k96qnt",
    "cmpreeerw000e59m2bnztke38",
    "cmpreeevz000g59m2pndifwrr",
    "cmpreefsx000w59m2e0e97smw",
    "cmpreefx0000y59m2e8d5y75o",
    "cmpreeg14001059m2vnb00lq9",
    "cmpreeg59001259m2vxz7f7jm",
    "cmpreefkm000s59m227scyc60",
    "cmpreef06000i59m2n81uj0f2",
    "cmpreef8i000m59m2pf6q3aix",
    "cmpreef4d000k59m2k9ejdgns",
    "cmpreefcl000o59m2s5ls1djp",
    "cmpreefgj000q59m2xlx983t8",
    "cmpreefow000u59m2xdv28p4e"
  ];

  await prisma.submission.deleteMany({ where: { problemId: { in: dummyIds } } });
  await prisma.testcase.deleteMany({ where: { problemId: { in: dummyIds } } });
  
  // ignore if ContestProblem doesn't exist, wrap in try catch just in case
  try {
    await prisma.contestProblem.deleteMany({ where: { problemId: { in: dummyIds } } });
  } catch(e) {}

  const result = await prisma.problem.deleteMany({
    where: {
      id: { in: dummyIds }
    }
  });

  console.log(`Successfully deleted ${result.count} dummy problems!`);
}

main()
  .catch(e => {
    console.error(e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
