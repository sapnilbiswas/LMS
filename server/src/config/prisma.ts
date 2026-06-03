import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

// Tenant scoping helper
// When collegeId is provided, all reads and writes are strictly filtered by collegeId.
export const tenantScopedPrisma = (collegeId: string | null) => {
  if (!collegeId) {
    // SUPER_ADMIN (null collegeId) accesses everything unscoped
    return prisma;
  }

  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          // Models that are explicitly scoped by collegeId
          const tenantModels = ['User', 'Classroom', 'Contest'];
          
          if (tenantModels.includes(model)) {
            const anyArgs = args as any;
            
            // Only add 'where' for read, update, or delete operations. create/createMany do not accept 'where'.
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
              // Auto-inject collegeId on create
              if (anyArgs.data) {
                if (Array.isArray(anyArgs.data)) {
                  anyArgs.data.forEach((d: any) => d.collegeId = collegeId);
                } else {
                  anyArgs.data.collegeId = collegeId;
                }
              }
            } else if (operation === 'update' || operation === 'updateMany' || operation === 'delete' || operation === 'deleteMany') {
              // Ensure we only modify our own records
              if (!anyArgs.where) anyArgs.where = {};
              anyArgs.where.collegeId = collegeId;
            }
          }
          
          const result = await query(args);
          
          // Post-query verification for findUnique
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
        },
      },
    },
  });
};
