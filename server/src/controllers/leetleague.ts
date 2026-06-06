import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class LeetLeagueController {
  static async getDashboardStats(req: Request, res: Response) {
    try {
      const { timeframe = 'all_time', startDate, endDate, collegeId, page = '1', limit = '10', search = '' } = req.query;

      let dateFilter: any = undefined;

      if (timeframe === 'today') {
        const start = new Date();
        start.setUTCHours(0, 0, 0, 0);
        const end = new Date();
        end.setUTCHours(23, 59, 59, 999);
        dateFilter = { gte: start, lte: end };
      } else if (timeframe === 'this_week') {
        const end = new Date();
        end.setUTCHours(23, 59, 59, 999);
        const start = new Date(end);
        start.setDate(start.getDate() - 7);
        start.setUTCHours(0, 0, 0, 0);
        dateFilter = { gte: start, lte: end };
      } else if (timeframe === 'date_range' && startDate && endDate) {
        dateFilter = {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string)
        };
      }

      // Base user filter (college or global)
      const userFilter: any = {};
      if (collegeId && collegeId !== 'all') {
        userFilter.collegeId = collegeId as string;
      }
      
      // Admin context restriction
      if (req.user?.role === 'ADMIN' && req.user?.collegeId) {
        userFilter.collegeId = req.user.collegeId;
      }

      // Search filter
      if (search) {
        userFilter.OR = [
          { name: { contains: search as string, mode: 'insensitive' } },
          { email: { contains: search as string, mode: 'insensitive' } }
        ];
      }

      // 1. Total Students
      const totalStudents = await prisma.user.count({ where: { role: 'USER', ...userFilter } });

      // Calculate solves
      let problemsSolved = 0;
      let timeframeSolves = 0;

      const allUsers = await prisma.user.findMany({
        where: { role: 'USER', ...userFilter },
        include: {
          college: true,
          leetCodeProfile: true,
          codeforcesProfile: true,
          codeChefProfile: true,
          platformDailyStats: dateFilter ? {
            where: { date: dateFilter }
          } : false
        }
      });

      // Calculate stats per user
      const userStats = allUsers.map(user => {
        // All-time total across all platforms
        const allTimeTotal = (user.leetCodeProfile?.totalSolved || 0) + 
                             (user.codeforcesProfile?.totalSolved || 0) + 
                             (user.codeChefProfile?.totalSolved || 0);
        
        // Timeframe total
        let timeframeTotal = allTimeTotal;
        if (dateFilter && user.platformDailyStats) {
          timeframeTotal = user.platformDailyStats.reduce((sum, stat) => sum + stat.submissions, 0);
        }

        problemsSolved += allTimeTotal;
        timeframeSolves += timeframeTotal;

        return {
          id: user.id,
          name: user.name,
          avatarUrl: user.avatarUrl,
          collegeName: user.college?.name || 'Unknown',
          collegeId: user.collegeId,
          allTimeTotal,
          timeframeTotal,
          easy: user.leetCodeProfile?.solvedEasy || 0,
          med: user.leetCodeProfile?.solvedMedium || 0,
          hard: user.leetCodeProfile?.solvedHard || 0,
          streak: Math.max(
            user.leetCodeProfile?.streak || 0, 
            user.codeforcesProfile?.streak || 0
          ),
          rating: Math.max(
            user.leetCodeProfile?.rating || 0,
            user.codeforcesProfile?.rating || 0,
            user.codeChefProfile?.rating || 0
          ),
          lcRank: user.leetCodeProfile?.globalRank || 0
        };
      });

      // Sort by timeframeTotal descending
      userStats.sort((a, b) => b.timeframeTotal - a.timeframeTotal);

      // Most Active
      const mostActive = userStats.length > 0 && userStats[0].timeframeTotal > 0 ? {
        name: userStats[0].name,
        solves: userStats[0].timeframeTotal
      } : null;

      // Top 3 Podium
      const top3 = userStats.slice(0, 3);

      // VS Bar Stats (Group by college)
      const collegeStatsMap: Record<string, { name: string, score: number }> = {};
      userStats.forEach(u => {
        if (!u.collegeId) return;
        if (!collegeStatsMap[u.collegeId]) {
          collegeStatsMap[u.collegeId] = { name: u.collegeName, score: 0 };
        }
        collegeStatsMap[u.collegeId].score += u.timeframeTotal;
      });

      const vsStatsArray = Object.values(collegeStatsMap).sort((a, b) => b.score - a.score);
      const vsStats = vsStatsArray.slice(0, 2); // Top 2 colleges

      // Pagination
      const pageNum = parseInt(page as string) || 1;
      const limitNum = parseInt(limit as string) || 10;
      const startIndex = (pageNum - 1) * limitNum;
      const paginatedUsers = userStats.slice(startIndex, startIndex + limitNum);

      res.json({
        totalStudents,
        problemsSolved: timeframe === 'all_time' ? problemsSolved : timeframeSolves,
        todaySolves: timeframeSolves, // Rename or keep as metric for the filtered timeframe
        mostActive,
        top3,
        vsStats,
        leaderboard: {
          data: paginatedUsers,
          meta: {
            total: userStats.length,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(userStats.length / limitNum)
          }
        }
      });
    } catch (error: any) {
      console.error('LeetLeague stats error:', error);
      res.status(500).json({ error: 'Failed to fetch LeetLeague stats' });
    }
  }
}
