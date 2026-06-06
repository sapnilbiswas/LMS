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
    const platform = (req.query.platform as string) || 'lms';
    const search = (req.query.search as string) || '';
    const timeRange = (req.query.timeRange as string) || 'all';
    const specificDate = req.query.date as string;

    const { redis } = require('../config/redis');
    const cacheKey = `leaderboard:${platform}:${req.collegeId || 'public'}:${page}:${limit}:${search}:${timeRange}:${specificDate || 'none'}`;
    
    const cached = await redis.get(cacheKey);
    if (cached) {
      return res.json(JSON.parse(cached));
    }

    let responseData;

    // Filter builder for user search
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

    let submissionsWhere: any = { verdict: 'AC' };
    
    if (platform === 'lms' && timeRange !== 'all') {
      const now = new Date();
      if (timeRange === 'today') {
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        submissionsWhere.createdAt = { gte: startOfToday };
      } else if (timeRange === 'week') {
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        submissionsWhere.createdAt = { gte: startOfWeek };
      } else if (timeRange === 'date' && specificDate) {
        const dateObj = new Date(specificDate);
        if (!isNaN(dateObj.getTime())) {
          const nextDay = new Date(dateObj);
          nextDay.setDate(dateObj.getDate() + 1);
          submissionsWhere.createdAt = { gte: dateObj, lt: nextDay };
        }
      }
    }

    if (platform === 'lms') {
      const activeUsers = await req.prisma.user.findMany({
        where: { role: 'USER', collegeId: req.collegeId, ...userSearchFilter },
        select: { id: true, name: true, email: true, avatarUrl: true, submissions: { where: submissionsWhere, select: { problemId: true } } },
      });
      const leaderboard = activeUsers.map((user: any) => {
        const uniqueSolves = new Set(user.submissions.map((s: any) => s.problemId)).size;
        return { userId: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl, solvedCount: uniqueSolves };
      }).sort((a: any, b: any) => b.solvedCount - a.solvedCount);

      const totalPages = Math.ceil(leaderboard.length / limit);
      const startIndex = (page - 1) * limit;
      responseData = { data: leaderboard.slice(startIndex, startIndex + limit), meta: { totalPages } };
    } 
    else if (platform === 'leetcode') {
      const users = await req.prisma.leetCodeProfile.findMany({
        where: { user: { role: 'USER', collegeId: req.collegeId, ...userSearchFilter } },
        include: { user: { select: { name: true, email: true, avatarUrl: true } } },
        orderBy: { rating: 'desc' }
      });
      const totalPages = Math.ceil(users.length / limit);
      const startIndex = (page - 1) * limit;
      responseData = { data: users.slice(startIndex, startIndex + limit).map((p: any) => ({ ...p, userId: p.userId, name: p.user.name, avatarUrl: p.user.avatarUrl })), meta: { totalPages } };
    }
    else if (platform === 'codeforces') {
      const users = await req.prisma.codeforcesProfile.findMany({
        where: { user: { role: 'USER', collegeId: req.collegeId, ...userSearchFilter } },
        include: { user: { select: { name: true, email: true, avatarUrl: true } } },
        orderBy: { rating: 'desc' }
      });
      const totalPages = Math.ceil(users.length / limit);
      const startIndex = (page - 1) * limit;
      responseData = { data: users.slice(startIndex, startIndex + limit).map((p: any) => ({ ...p, userId: p.userId, name: p.user.name, avatarUrl: p.user.avatarUrl })), meta: { totalPages } };
    }
    else if (platform === 'codechef') {
      const users = await req.prisma.codeChefProfile.findMany({
        where: { user: { role: 'USER', collegeId: req.collegeId, ...userSearchFilter } },
        include: { user: { select: { name: true, email: true, avatarUrl: true } } },
        orderBy: { rating: 'desc' }
      });
      const totalPages = Math.ceil(users.length / limit);
      const startIndex = (page - 1) * limit;
      responseData = { data: users.slice(startIndex, startIndex + limit).map((p: any) => ({ ...p, userId: p.userId, name: p.user.name, avatarUrl: p.user.avatarUrl })), meta: { totalPages } };
    }

    // Cache for 5 minutes (300 seconds)
    await redis.setex(cacheKey, 300, JSON.stringify(responseData));
    res.json(responseData);
  } catch (err: any) {
    next(err);
  }
});

export default router;
