import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

const router = Router();

router.use(requireAuth);
router.use(withTenant);

router.get('/', async (req, res, next) => {
  try {
    if (!req.prisma) {
      return res.status(500).json({ error: { code: 'PRISMA_MISSING', message: 'Tenant database client not initialized' } });
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;

    // Caching logic
    const { redis } = require('../config/redis');
    const cacheKey = `leaderboard:global:${req.collegeId || 'public'}:${page}:${limit}`;
    
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json(JSON.parse(cached));
    }

    // Fetch all students (USER role) under the current college tenancy
    const activeUsers = await req.prisma.user.findMany({
      where: {
        role: 'USER',
        collegeId: req.collegeId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        submissions: {
          where: {
            verdict: 'AC',
          },
          select: {
            problemId: true,
          },
        },
      },
    });

    // Pagination parameters already extracted above
    // Aggregate unique solves in memory
    const leaderboard = activeUsers.map((user: any) => {
      const uniqueSolves = new Set(user.submissions.map((s: any) => s.problemId)).size;
      return {
        userId: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        solvedCount: uniqueSolves,
      };
    }).sort((a: any, b: any) => b.solvedCount - a.solvedCount);

    const totalPages = Math.ceil(leaderboard.length / limit);
    const startIndex = (page - 1) * limit;
    const paginatedLeaderboard = leaderboard.slice(startIndex, startIndex + limit);

    const responseData = {
      data: paginatedLeaderboard,
      meta: { totalPages }
    };

    // Cache for 5 minutes (300 seconds)
    await redis.setex(cacheKey, 300, JSON.stringify(responseData));

    res.json(responseData);
  } catch (err: any) {
    next(err);
  }
});

export default router;
