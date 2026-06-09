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
    const timeRange = (req.query.timeRange as string) || 'all_time';
    const dateParam = req.query.date as string;
    const sortBy = (req.query.sortBy as string) || 'rating';
    const sortOrder = (req.query.sortOrder as string) === 'asc' ? 'asc' : 'desc';

    const { redis } = require('../config/redis');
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
      const submissionFilter: any = { verdict: 'AC' };
      if (startDate && endDate) {
        submissionFilter.createdAt = { gte: startDate, lt: endDate };
      }

      const activeUsers = await req.prisma.user.findMany({
        where: { role: 'USER', collegeId: req.collegeId, ...userSearchFilter },
        select: { id: true, name: true, email: true, avatarUrl: true, submissions: { where: submissionFilter, select: { problemId: true } } },
      });
      const leaderboard = activeUsers.map((user: any) => {
        const uniqueSolves = new Set(user.submissions.map((s: any) => s.problemId)).size;
        return { userId: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl, solvedCount: uniqueSolves };
      });
      
      // Filter out users with 0 solves if a time filter is applied, unless everyone has 0
      const filteredLeaderboard = timeRange === 'all_time' ? leaderboard : leaderboard.filter((u: any) => u.solvedCount > 0);
      filteredLeaderboard.sort((a: any, b: any) => b.solvedCount - a.solvedCount);

      const totalPages = Math.ceil(filteredLeaderboard.length / limit) || 1;
      const startIndex = (page - 1) * limit;
      responseData = { data: filteredLeaderboard.slice(startIndex, startIndex + limit), meta: { totalPages } };
    } 
    else {
      let profileModelName = '';
      if (platform === 'leetcode') profileModelName = 'leetCodeProfile';
      if (platform === 'codeforces') profileModelName = 'codeforcesProfile';
      if (platform === 'codechef') profileModelName = 'codeChefProfile';

      if (profileModelName) {
        if (timeRange === 'all_time') {
          let orderByObj: any = { rating: sortOrder };
          if (sortBy === 'easy' && platform === 'leetcode') orderByObj = { solvedEasy: sortOrder };
          if (sortBy === 'medium' && platform === 'leetcode') orderByObj = { solvedMedium: sortOrder };
          if (sortBy === 'hard' && platform === 'leetcode') orderByObj = { solvedHard: sortOrder };
          if (sortBy === 'total') orderByObj = { totalSolved: sortOrder };
          if (sortBy === 'streak' && platform !== 'codechef') orderByObj = { streak: sortOrder };

          const profiles = await (req.prisma as any)[profileModelName].findMany({
            where: { user: { role: 'USER', collegeId: req.collegeId, ...userSearchFilter } },
            include: { user: { select: { name: true, email: true, avatarUrl: true } } },
            orderBy: orderByObj
          });
          const totalPages = Math.ceil(profiles.length / limit) || 1;
          const startIndex = (page - 1) * limit;
          responseData = { data: profiles.slice(startIndex, startIndex + limit).map((p: any) => ({ ...p, userId: p.userId, name: p.user.name, avatarUrl: p.user.avatarUrl })), meta: { totalPages } };
        } else {
          const stats = await req.prisma.platformDailyStats.groupBy({
            by: ['userId'],
            where: { platform, date: { gte: startDate, lt: endDate }, user: { role: 'USER', collegeId: req.collegeId, ...userSearchFilter } },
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
          
          const data = paginatedStats.map((stat: any) => {
            const profile = profiles.find((p: any) => p.userId === stat.userId);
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
