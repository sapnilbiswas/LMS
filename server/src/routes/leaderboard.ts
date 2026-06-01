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

    // Caching logic
    const { redis } = require('../config/redis');
    const cacheKey = `leaderboard:global:${req.collegeId || 'public'}`;
    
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

    // Aggregate unique solves in memory
    const leaderboard = activeUsers.map((user: any) => {
      const uniqueSolves = new Set(user.submissions.map((s: any) => s.problemId)).size;
      return {
        userId: user.id,
        name: user.name,
        email: user.email,
        solvedCount: uniqueSolves,
      };
    }).sort((a: any, b: any) => b.solvedCount - a.solvedCount);

    // Cache for 5 minutes (300 seconds)
    await redis.setex(cacheKey, 300, JSON.stringify(leaderboard));

    res.json(leaderboard);
  } catch (err: any) {
    next(err);
  }
});

export default router;
