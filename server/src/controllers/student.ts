import { Request, Response } from 'express';

export class StudentController {
  static async getDashboardStats(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      
      const { redis } = require('../config/redis');
      const cacheKey = `dashboard:stats:${userId}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(JSON.parse(cached));
      }

      const prisma = req.prisma;

      // 1. Total available problems (considering PUBLIC or CONTEST_ONLY active)
      const grandTotalProblems = await prisma.problem.count({
        where: {
          OR: [
            { visibility: 'PUBLIC' },
            { 
              visibility: 'CONTEST_ONLY', 
              lockedUntil: { lte: new Date() } 
            }
          ]
        }
      });

      // We also need total count of easy, medium, hard problems available
      // Unfortunately Prisma groupBy doesn't work well with OR conditions and enums without multiple queries,
      // so we do 3 fast counts.
      const totalEasy = await prisma.problem.count({
        where: { difficulty: 'EASY', OR: [{ visibility: 'PUBLIC' }, { visibility: 'CONTEST_ONLY', lockedUntil: { lte: new Date() } }] }
      });
      const totalMedium = await prisma.problem.count({
        where: { difficulty: 'MEDIUM', OR: [{ visibility: 'PUBLIC' }, { visibility: 'CONTEST_ONLY', lockedUntil: { lte: new Date() } }] }
      });
      const totalHard = await prisma.problem.count({
        where: { difficulty: 'HARD', OR: [{ visibility: 'PUBLIC' }, { visibility: 'CONTEST_ONLY', lockedUntil: { lte: new Date() } }] }
      });

      // 2. Solved problems breakdown
      // First, get distinct problem IDs the user has solved
      const solvedSubmissions = await prisma.submission.findMany({
        where: { userId, verdict: 'AC' },
        distinct: ['problemId'],
        select: {
          problem: {
            select: { difficulty: true }
          }
        }
      });

      let easySolved = 0, mediumSolved = 0, hardSolved = 0;
      solvedSubmissions.forEach((sub: any) => {
        const d = sub.problem?.difficulty;
        if (d === 'EASY') easySolved++;
        else if (d === 'MEDIUM') mediumSolved++;
        else if (d === 'HARD') hardSolved++;
      });
      const totalSolved = easySolved + mediumSolved + hardSolved;

      // 3. Total submissions
      const totalSubmissions = await prisma.submission.count({
        where: { userId }
      });

      // 4. Joined Contests
      const contestsJoined = await prisma.contestRegistration.count({
        where: { userId }
      });

      // 5. Activity Map (Last 365 Days)
      const oneYearAgo = new Date();
      oneYearAgo.setDate(oneYearAgo.getDate() - 365);
      oneYearAgo.setHours(0, 0, 0, 0);

      const recentSubmissions = await prisma.submission.findMany({
        where: { userId, createdAt: { gte: oneYearAgo } },
        select: { createdAt: true }
      });

      const activityMap: Record<string, number> = {};
      recentSubmissions.forEach((s: any) => {
        const dString = new Date(s.createdAt).toDateString();
        activityMap[dString] = (activityMap[dString] || 0) + 1;
      });

      // 6. Streak Calculation
      let currentStreak = 0;
      const allAcDates = await prisma.submission.findMany({
        where: { userId, verdict: 'AC' },
        select: { createdAt: true }
      });
      const uniqueAcDates = new Set(allAcDates.map((s: any) => new Date(s.createdAt).toDateString()));
      
      const checkDate = new Date();
      if (!uniqueAcDates.has(checkDate.toDateString())) {
        checkDate.setDate(checkDate.getDate() - 1);
      }
      while (uniqueAcDates.has(checkDate.toDateString())) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      }

      // 7. Recent ACs (for LeetCode-like problem list)
      const recentACs = await prisma.submission.findMany({
        where: { userId, verdict: 'AC' },
        orderBy: { createdAt: 'desc' },
        take: 15,
        select: {
          id: true,
          createdAt: true,
          problem: {
            select: { id: true, title: true }
          }
        }
      });

      const responseData = {
        totalSolved,
        grandTotalProblems,
        easySolved,
        totalEasyCount: totalEasy,
        mediumSolved,
        totalMediumCount: totalMedium,
        hardSolved,
        totalHardCount: totalHard,
        totalSubmissions,
        contestsJoined,
        activityMap,
        currentStreak,
        recentACs
      };

      await redis.setex(cacheKey, 60, JSON.stringify(responseData));
      res.json(responseData);
    } catch (err: any) {
      console.error('Dashboard Stats Error:', err);
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
