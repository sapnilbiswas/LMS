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
          const tenantModels = ['User', 'Classroom', 'Problem', 'Contest'];
          
          if (tenantModels.includes(model)) {
            const anyArgs = args as any;
            
            // Only add 'where' for read, update, or delete operations. create/createMany do not accept 'where'.
            const needsWhere = ['findMany', 'findFirst', 'findUnique', 'update', 'updateMany', 'delete', 'deleteMany'].includes(operation);
            if (needsWhere && !anyArgs.where) {
              anyArgs.where = {};
            }
            
            if (operation === 'findMany' || operation === 'findFirst' || operation === 'findUnique') {
              if (model === 'Problem') {
                 // For problems: allow own problems OR global problems
                 const currentWhere = anyArgs.where;
                 if (currentWhere.collegeId === undefined && !currentWhere.OR) {
                    anyArgs.where = {
                      ...currentWhere,
                      OR: [
                        { collegeId },
                        { collegeId: null }
                      ]
                    };
                 }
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
              anyArgs.where.collegeId = collegeId;
            }
          }
          
          // Models that are scoped by classroomId (which is owned by collegeId)
          // We rely on service-level checks or nested connects for deeper scoping, 
          // or we can add it here if needed. For now, strict collegeId scope on top-level models.
          
          return query(args);
        },
      },
    },
  });
};
