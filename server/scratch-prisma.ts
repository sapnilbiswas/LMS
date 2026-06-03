import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const tenantScopedPrisma = (collegeId: string | null) => {
  if (!collegeId) return prisma;
  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (model === 'Contest' && operation === 'findUnique') {
            const anyArgs = args as any;
            if (!anyArgs.where) anyArgs.where = {};
            const existingWhere = anyArgs.where;
            anyArgs.where = {
              AND: [
                existingWhere,
                { OR: [{ collegeId: collegeId }, { isGlobal: true }] }
              ]
            };
          }
          return query(args);
        }
      }
    }
  });
};

async function main() {
  const p = tenantScopedPrisma("test-college");
  try {
    await (p as any).contest.findUnique({ where: { id: "test-id" } });
    console.log("SUCCESS");
  } catch(e) {
    console.log("ERROR:", e.message);
  }
}
main().finally(() => prisma.$disconnect());
