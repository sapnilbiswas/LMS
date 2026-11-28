import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { requireAuth } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';
import { redis } from '../config/redis';

const router = Router();

router.use(requireAuth);
router.use(withTenant);

router.get('/', async (req, res, next) => {
  try {
    if (!req.prisma) {
      return res.status(500).json({ error: { code: 'PRISMA_MISSING', message: 'Tenant database client not initialized' } });
    }

    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, Math.min(200, parseInt(req.query.limit as string) || 50));
    const platform = (req.query.platform as string) || 'lms';
    const search = (req.query.search as string) || '';
    const timeRange = (req.query.timeRange as string) || 'all_time';
    const dateParam = req.query.date as string;
    const sortBy = (req.query.sortBy as string) || 'rating';
    const sortOrder = (req.query.sortOrder as string) === 'asc' ? 'asc' : 'desc';

    const cacheKey = `leaderboard:${platform}:${timeRange}:${dateParam || 'none'}:${req.collegeId || 'public'}:${page}:${limit}:${search}:${sortBy}:${sortOrder}`;
    
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json(JSON.parse(cached));
    }

    let responseData;

    const searchFilter = search ? {
      OR: [
        { name: { contains: search, mode: 'insensitive' as const } },
        { email: { contains: search, mode: 'insensitive' as const } }
      ]
    } : {};

    const userSearchFilter = {
      ...searchFilter,
      approvalStatus: 'APPROVED' as const
    };

    let startDate: Date | undefined;
    let endDate: Date | undefined;

    const now = new Date();
    if (timeRange === 'today') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    } else if (timeRange === 'this_week') {
      const day = now.getDay() || 7;
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day + 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    } else if (timeRange === 'date' && dateParam) {
      const d = new Date(dateParam);
      startDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      endDate = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    }

    if (platform === 'lms') {
      const offset = (page - 1) * limit;
      const collegeCondition = req.collegeId
        ? Prisma.sql`AND u."collegeId" = ${req.collegeId}`
        : Prisma.empty;
      const searchPattern = search ? `%${search}%` : null;
      const searchCondition = searchPattern
        ? Prisma.sql`AND (u.name ILIKE ${searchPattern} OR u.email ILIKE ${searchPattern})`
        : Prisma.empty;

      let rows: any[];
      let countRows: any[];

      if (startDate && endDate) {
        const dateCondition = Prisma.sql`AND s."createdAt" >= ${startDate} AND s."createdAt" < ${endDate}`;
        [rows, countRows] = await Promise.all([
          req.prisma.$queryRaw`
            SELECT u.id AS "userId", u.name, u.email, u."avatarUrl",
                   COUNT(DISTINCT s."problemId") AS "solvedCount"
            FROM "User" u
            INNER JOIN "Submission" s ON s."userId" = u.id AND s.verdict = 'AC' ${dateCondition}
            WHERE u.role = 'USER' AND u."approvalStatus" = 'APPROVED'
            ${collegeCondition}
            ${searchCondition}
            GROUP BY u.id, u.name, u.email, u."avatarUrl"
            ORDER BY "solvedCount" DESC, u.name ASC
            LIMIT ${limit} OFFSET ${offset}
          `,
          req.prisma.$queryRaw`
            SELECT COUNT(DISTINCT u.id) AS total
            FROM "User" u
            INNER JOIN "Submission" s ON s."userId" = u.id AND s.verdict = 'AC' ${dateCondition}
            WHERE u.role = 'USER' AND u."approvalStatus" = 'APPROVED'
            ${collegeCondition}
            ${searchCondition}
          `,
        ]);
      } else {
        [rows, countRows] = await Promise.all([
          req.prisma.$queryRaw`
            SELECT u.id AS "userId", u.name, u.email, u."avatarUrl",
                   COUNT(DISTINCT s."problemId") AS "solvedCount"
            FROM "User" u
            LEFT JOIN "Submission" s ON s."userId" = u.id AND s.verdict = 'AC'
            WHERE u.role = 'USER' AND u."approvalStatus" = 'APPROVED'
            ${collegeCondition}
            ${searchCondition}
            GROUP BY u.id, u.name, u.email, u."avatarUrl"
            ORDER BY "solvedCount" DESC, u.name ASC
            LIMIT ${limit} OFFSET ${offset}
          `,
          req.prisma.$queryRaw`
            SELECT COUNT(*) AS total
            FROM "User" u
            WHERE u.role = 'USER' AND u."approvalStatus" = 'APPROVED'
            ${collegeCondition}
            ${searchCondition}
          `,
        ]);
      }

      const totalCount = Number(countRows[0]?.total || 0);
      const totalPages = Math.ceil(totalCount / limit) || 1;
      const data = rows.map((row: any) => ({
        userId: row.userId,
        name: row.name,
        email: row.email,
        avatarUrl: row.avatarUrl,
        solvedCount: Number(row.solvedCount || 0),
      }));

      responseData = { data, meta: { totalPages } };
    } 
    else {
      let profileModelName = '';
      if (platform === 'leetcode') profileModelName = 'leetCodeProfile';
      if (platform === 'codeforces') profileModelName = 'codeforcesProfile';
      if (platform === 'codechef') profileModelName = 'codeChefProfile';

      if (profileModelName) {
        const collegeFilter = req.collegeId ? { collegeId: req.collegeId } : {};

        if (timeRange === 'all_time') {
          let orderByObj: any = { rating: sortOrder };
          if (sortBy === 'easy' && platform === 'leetcode') orderByObj = { solvedEasy: sortOrder };
          if (sortBy === 'medium' && platform === 'leetcode') orderByObj = { solvedMedium: sortOrder };
          if (sortBy === 'hard' && platform === 'leetcode') orderByObj = { solvedHard: sortOrder };
          if (sortBy === 'total') orderByObj = { totalSolved: sortOrder };
          if (sortBy === 'streak' && platform !== 'codechef') orderByObj = { streak: sortOrder };

          const skip = (page - 1) * limit;
          const profileWhere = { user: { role: 'USER', ...collegeFilter, ...userSearchFilter } };
          const profileModel = (req.prisma as any)[profileModelName];

          const [profiles, totalCount] = await Promise.all([
            profileModel.findMany({
              where: profileWhere,
              include: { user: { select: { name: true, email: true, avatarUrl: true } } },
              orderBy: orderByObj,
              skip,
              take: limit,
            }),
            profileModel.count({ where: profileWhere }),
          ]);

          const totalPages = Math.ceil(totalCount / limit) || 1;
          responseData = {
            data: profiles.map((p: any) => ({ ...p, userId: p.userId, name: p.user.name, avatarUrl: p.user.avatarUrl })),
            meta: { totalPages },
          };
        } else {
          const stats = await req.prisma.platformDailyStats.groupBy({
            by: ['userId'],
            where: { platform, date: { gte: startDate, lt: endDate }, user: { role: 'USER', ...collegeFilter, ...userSearchFilter } },
            _sum: { submissions: true }
          });
          const sortedStats = stats.sort((a: any, b: any) => (b._sum.submissions || 0) - (a._sum.submissions || 0));
          const filteredStats = sortedStats.filter((s: any) => (s._sum.submissions || 0) > 0);

          const totalPages = Math.ceil(filteredStats.length / limit) || 1;
          const startIndex = (page - 1) * limit;
          const paginatedStats = filteredStats.slice(startIndex, startIndex + limit);
          
          const userIds = paginatedStats.map((s: any) => s.userId);
          const profiles = await (req.prisma as any)[profileModelName].findMany({
            where: { userId: { in: userIds } },
            include: { user: { select: { name: true, email: true, avatarUrl: true } } }
          });
          const profileMap = new Map<string, any>(profiles.map((p: any) => [p.userId, p]));
          
          const data = paginatedStats.map((stat: any) => {
            const profile = profileMap.get(stat.userId);
            if (!profile) return { userId: stat.userId, name: 'Unknown', solvedCount: stat._sum.submissions || 0 };
            return { ...profile, userId: stat.userId, name: profile.user.name, avatarUrl: profile.user.avatarUrl, solvedCount: stat._sum.submissions || 0 };
          });
          responseData = { data, meta: { totalPages } };
        }
      } else {
        responseData = { data: [], meta: { totalPages: 1 } };
      }
    }

    // Cache for 5 minutes (300 seconds)
    await redis.setex(cacheKey, 300, JSON.stringify(responseData));
    res.json(responseData);
  } catch (err: any) {
    next(err);
  }
});

export default router;
