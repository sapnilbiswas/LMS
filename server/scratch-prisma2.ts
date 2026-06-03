import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const tenantScopedPrisma = (collegeId: string | null) => {
  if (!collegeId) return prisma;
  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const tenantModels = ['User', 'Classroom', 'Contest'];
          
          if (tenantModels.includes(model)) {
            const anyArgs = args as any;
            const needsWhere = ['findMany', 'findFirst', 'update', 'updateMany', 'delete', 'deleteMany'].includes(operation);
            if (needsWhere && !anyArgs.where) {
              anyArgs.where = {};
            }
            
            if (operation === 'findMany' || operation === 'findFirst') {
              if (model === 'Contest') {
                const existingWhere = anyArgs.where;
                anyArgs.where = {
                  AND: [
                    existingWhere,
                    { OR: [{ collegeId: collegeId }, { isGlobal: true }] }
                  ]
                };
              } else {
                anyArgs.where.collegeId = collegeId;
              }
            } else if (operation === 'create' || operation === 'createMany') {
              if (anyArgs.data) {
                if (Array.isArray(anyArgs.data)) {
                  anyArgs.data.forEach((d: any) => d.collegeId = collegeId);
                } else {
                  anyArgs.data.collegeId = collegeId;
                }
              }
            } else if (operation === 'update' || operation === 'updateMany' || operation === 'delete' || operation === 'deleteMany') {
              if (!anyArgs.where) anyArgs.where = {};
              anyArgs.where.collegeId = collegeId;
            }
          }
          
          const result = await query(args);
          
          if (result && operation === 'findUnique' && tenantModels.includes(model)) {
            const res = result as any;
            if (model === 'Contest') {
               if (res.collegeId !== collegeId && !res.isGlobal) {
                 return null;
               }
            } else {
               if (res.collegeId !== collegeId) {
                 return null;
               }
            }
          }
          
          return result;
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
