import { Request, Response } from 'express';

export class StudentController {
  static async scrapeUrl(req: Request, res: Response) {
    try {
      const { url } = req.query;
      if (!url || typeof url !== 'string') return res.status(400).json({ error: 'url is required' });
      const response = await fetch(url);
      const html = await response.text();
      res.json({ contents: html });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async scrapeCode360(req: Request, res: Response) {
    try {
      const { slug } = req.query;
      if (!slug || typeof slug !== 'string') return res.status(400).json({ error: 'slug is required' });
      const response = await fetch(`https://api.codingninjas.com/api/v3/public_section/problem_detail?slug=${slug}`);
      const data = await response.json();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async scrapeLeetcode(req: Request, res: Response) {
    try {
      const { slug } = req.query;
      if (!slug || typeof slug !== 'string') return res.status(400).json({ error: 'slug is required' });
      const response = await fetch(`https://alfa-leetcode-api.onrender.com/select?titleSlug=${slug}`);
      const data = await response.json();
      
      try {
        const fs = require('fs');
        const path = require('path');
        const companiesPath = path.join(__dirname, '..', '..', 'data', 'leetcode-companies.json');
        if (fs.existsSync(companiesPath)) {
          const companyMap = JSON.parse(fs.readFileSync(companiesPath, 'utf8'));
          if (companyMap[slug]) {
            data.companies = companyMap[slug];
          }
        }
      } catch (err) {
        console.error('Error fetching leetcode companies map', err);
      }

      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async getDashboardStats(req: Request, res: Response) {
    const startTotal = Date.now();
    const logFile = require("fs").createWriteStream("latency.log", {flags: "a"});
    logFile.write(`[Start] Dashboard request\n`);
    try {
      const userId = req.user!.id;
      
      const { redis } = require('../config/redis');
      const cacheKey = `dashboard:stats:${userId}`;
      const startRedisGet = Date.now();
      const cached = await redis.get(cacheKey);
      logFile.write(`[Redis Get] took ${Date.now() - startRedisGet}ms\n`);
      if (cached) {
        console.log(`[Dashboard] Cache HIT for ${userId}`);
        logFile.write(`[Cache HIT] Total time: ${Date.now() - startTotal}ms\n`);
        return res.json(JSON.parse(cached));
      }
      console.log(`[Dashboard] Cache MISS for ${userId}`);

      const prisma = req.prisma;

      const globalCacheKey = `dashboard:global_stats`;
      let globalStats = await redis.get(globalCacheKey);
      
      if (!globalStats) {
        const counts: any = await prisma.$queryRaw`
          SELECT difficulty, COUNT(*) as count
          FROM "Problem"
          WHERE visibility = 'PUBLIC' 
             OR (visibility = 'CONTEST_ONLY' AND "lockedUntil" <= NOW())
          GROUP BY difficulty
        `;
        let grandTotalProblems = 0, totalEasy = 0, totalMedium = 0, totalHard = 0;
        counts.forEach((c: any) => {
          const num = Number(c.count);
          grandTotalProblems += num;
          if (c.difficulty === 'EASY') totalEasy = num;
          if (c.difficulty === 'MEDIUM') totalMedium = num;
          if (c.difficulty === 'HARD') totalHard = num;
        });
        globalStats = JSON.stringify({ grandTotalProblems, totalEasy, totalMedium, totalHard });
        await redis.setex(globalCacheKey, 600, globalStats); // Cache for 10 minutes globally
      }

      const { grandTotalProblems, totalEasy: totalEasyCount, totalMedium: totalMediumCount, totalHard: totalHardCount } = JSON.parse(globalStats);

      const startDb = Date.now();
      const [megaQueryResult] = await Promise.all([
        prisma.$queryRaw`
          SELECT
            (
              SELECT json_agg(json_build_object('difficulty', difficulty, 'count', count))
              FROM (
                SELECT p.difficulty, COUNT(DISTINCT s."problemId") as count
                FROM "Submission" s
                JOIN "Problem" p ON s."problemId" = p.id
                WHERE s."userId" = ${userId} AND s.verdict = 'AC'
                GROUP BY p.difficulty
              ) t
            ) as "solvedStats",
            (
              SELECT json_agg(json_build_object('date', date, 'count', count))
              FROM (
                SELECT DATE("createdAt") as date, COUNT(*) as count
                FROM "Submission"
                WHERE "userId" = ${userId} AND "createdAt" >= NOW() - INTERVAL '1 year'
                GROUP BY DATE("createdAt")
              ) t
            ) as "activityMapRaw",
            (
              SELECT json_agg(json_build_object('date', date))
              FROM (
                SELECT DISTINCT DATE("createdAt") as date 
                FROM "Submission" 
                WHERE "userId" = ${userId} AND verdict = 'AC'
                ORDER BY date DESC
              ) t
            ) as "distinctAcDatesRaw",
            (
              SELECT json_agg(json_build_object('id', id, 'createdAt', "createdAt", 'problem', json_build_object('id', "problemId", 'title', title)))
              FROM (
                SELECT s.id, s."createdAt", p.id as "problemId", p.title as title
                FROM "Submission" s
                JOIN "Problem" p ON s."problemId" = p.id
                WHERE s."userId" = ${userId} AND s.verdict = 'AC'
                ORDER BY s."createdAt" DESC
                LIMIT 15
              ) t
            ) as "recentACs",
            (
              SELECT json_agg(json_build_object('id', r."contestId", 'title', c.title, 'score', r."scorePenalty", 'registeredAt', r."registeredAt"))
              FROM (
                SELECT "contestId", "registeredAt", "scorePenalty"
                FROM "ContestRegistration"
                WHERE "userId" = ${userId}
                ORDER BY "registeredAt" DESC
                LIMIT 10
              ) r
              JOIN "Contest" c ON r."contestId" = c.id
            ) as "recentContests",
            (SELECT COUNT(*) FROM "Submission" WHERE "userId" = ${userId}) as "totalSubmissions",
            (SELECT COUNT(*) FROM "ContestRegistration" WHERE "userId" = ${userId}) as "contestsJoined"
        `
      ]);
      logFile.write(`[Mega Query] took ${Date.now() - startDb}ms\n`);

      const mega = (megaQueryResult as any[])[0] || {};
      const recentACs = (mega.recentACs || []).map((ac: any) => {
        let createdStr = ac.createdAt;
        if (typeof createdStr === 'string' && !createdStr.endsWith('Z') && !createdStr.includes('+')) {
          createdStr = createdStr.replace(' ', 'T') + 'Z';
        }
        return { ...ac, createdAt: createdStr };
      });
      const recentContests = mega.recentContests || [];
      const solvedStats = mega.solvedStats || [];
      const activityMapRaw = mega.activityMapRaw || [];
      const distinctAcDatesRaw = mega.distinctAcDatesRaw || [];
      const totalSubmissions = Number(mega.totalSubmissions || 0);
      const contestsJoined = Number(mega.contestsJoined || 0);

      let easySolved = 0, mediumSolved = 0, hardSolved = 0;
      solvedStats.forEach((c: any) => {
        const num = Number(c.count);
        if (c.difficulty === 'EASY') easySolved = num;
        if (c.difficulty === 'MEDIUM') mediumSolved = num;
        if (c.difficulty === 'HARD') hardSolved = num;
      });
      const totalSolved = easySolved + mediumSolved + hardSolved;

      const activityMap: Record<string, number> = {};
      activityMapRaw.forEach((row: any) => {
        const dString = new Date(row.date).toDateString();
        activityMap[dString] = Number(row.count);
      });

      let currentStreak = 0;
      const uniqueAcDates = new Set(distinctAcDatesRaw.map((r: any) => new Date(r.date).toDateString()));
      
      const checkDate = new Date();
      if (!uniqueAcDates.has(checkDate.toDateString())) {
        checkDate.setDate(checkDate.getDate() - 1);
      }
      while (uniqueAcDates.has(checkDate.toDateString())) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      }

      const responseData = {
        totalSolved,
        grandTotalProblems,
        easySolved,
        totalEasyCount,
        mediumSolved,
        totalMediumCount,
        hardSolved,
        totalHardCount,
        totalSubmissions,
        contestsJoined,
        activityMap,
        currentStreak,
        recentACs,
        recentContests
      };

      const startRedis = Date.now();
      await redis.setex(cacheKey, 43200, JSON.stringify(responseData));
      console.log(`[Dashboard] Redis set took ${Date.now() - startRedis}ms`);
      logFile.write(`[End] Total time: ${Date.now() - startTotal}ms\n`);
      res.json(responseData);
    } catch (err: any) {
      console.error('Dashboard Stats Error:', err);
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getCustomSheets(req: Request, res: Response) {
    try {
      const prisma = req.prisma as any;
      const sheets = await prisma.customSheet.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'desc' }
      });
      res.json(sheets);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async createCustomSheet(req: Request, res: Response) {
    try {
      const prisma = req.prisma as any;
      const { title, subtitle, icon, bannerGradient, accentColor } = req.body;
      const sheet = await prisma.customSheet.create({
        data: {
          userId: req.user!.id,
          title,
          subtitle,
          icon,
          bannerGradient,
          accentColor,
          problems: []
        }
      });
      res.json(sheet);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async updateCustomSheet(req: Request, res: Response) {
    try {
      const prisma = req.prisma as any;
      const { id } = req.params;
      const { problems, title } = req.body;
      
      const sheet = await prisma.customSheet.findUnique({ where: { id } });
      if (!sheet || sheet.userId !== req.user!.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const updateData: any = {};
      if (problems !== undefined) updateData.problems = problems;
      if (title !== undefined && title.trim() !== '') updateData.title = title.trim();

      const updated = await prisma.customSheet.update({
        where: { id },
        data: updateData
      });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  static async deleteCustomSheet(req: Request, res: Response) {
    try {
      const prisma = req.prisma as any;
      const { id } = req.params;
      
      const sheet = await prisma.customSheet.findUnique({ where: { id } });
      if (!sheet || sheet.userId !== req.user!.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      await prisma.customSheet.delete({ where: { id } });
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
}
