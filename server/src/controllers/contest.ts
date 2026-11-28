import { Request, Response } from 'express';
import { ContestService } from '../services/contest';
import { getS3Text } from '../config/s3';
import { redis } from '../config/redis';
import axios from 'axios';
import * as cheerio from 'cheerio';

let externalContestsInFlight: Promise<any[]> | null = null;

export function resetExternalContestsInFlight(): void {
  externalContestsInFlight = null;
}

async function fetchCompeteApiContests(): Promise<any[]> {
  const resApi = await axios.get('https://competeapi.vercel.app/contests/upcoming/', { timeout: 8000 });
  if (!Array.isArray(resApi.data)) return [];

  return resApi.data.map((c: any) => ({
    platform: c.site ? c.site.toLowerCase() : 'other',
    title: c.title,
    startTime: c.startTime,
    endTime: c.endTime || (c.startTime + (c.duration || 0)),
    url: c.url || ''
  }));
}

async function fetchAtCoderContests(): Promise<any[]> {
  const resAtCoder = await axios.get('https://atcoder.jp/contests/?lang=en', {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
    },
    timeout: 8000
  });
  const $ = cheerio.load(resAtCoder.data);
  const contests: any[] = [];

  $('#contest-table-upcoming tbody tr').each((_, el) => {
    const timeEl = $(el).find('td:nth-child(1) a');
    const nameEl = $(el).find('td:nth-child(2) a');
    const durationText = $(el).find('td:nth-child(3)').text().trim();

    const timeText = timeEl.text().trim();
    const href = nameEl.attr('href') || '';
    const name = nameEl.text().trim();
    const url = href ? `https://atcoder.jp${href}` : '';

    if (name && timeText) {
      const startTime = new Date(timeText).getTime();
      let durationMs = 0;
      if (durationText.includes(':')) {
        const [h, m] = durationText.split(':').map(Number);
        durationMs = (h * 60 + m) * 60 * 1000;
      }
      contests.push({
        platform: 'atcoder',
        title: name,
        startTime,
        endTime: startTime + (durationMs || 7200000),
        url
      });
    }
  });

  return contests;
}

export class ContestController {
  static async register(req: Request, res: Response) {
    try {
      const contestId = req.params.id || req.body.contestId;
      if (!contestId || contestId === 'undefined') {
        throw new Error('Invalid contest ID');
      }
      const registration = await ContestService.registerUser(req.prisma, contestId, req.user!.id);
      res.status(201).json(registration);
    } catch (err: any) {
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: err.message } });
    }
  }

  static async listContests(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const skip = (page - 1) * limit;
      
      const activeOnly = req.query.active === 'true';
      const now = new Date();

      // Fetch user's classrooms to build a shared cache key
      const userClassrooms = await req.prisma.classroomMember.findMany({
        where: { userId: req.user!.id },
        select: { classroomId: true },
        orderBy: { classroomId: 'asc' }
      });
      const classroomIds = userClassrooms.map((c: any) => c.classroomId).join(',');

      // Caching logic
      const globalCacheKey = `contests:global:${req.user!.collegeId || 'none'}:${classroomIds}:${activeOnly}:${page}:${limit}`;
      
      let contestsData: any;
      let totalCount = 0;

      const cached = await redis.get(globalCacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        contestsData = parsed.contests;
        totalCount = parsed.total;
      } else {
        const orConditions: any[] = [
          { isGlobal: true },
          { classroomId: { in: userClassrooms.map((c: any) => c.classroomId) } }
        ];

        if (req.user!.collegeId) {
          orConditions.push({
            AND: [
              { isPublic: true },
              { collegeId: req.user!.collegeId }
            ]
          });
        }
        
        const whereClause: any = { OR: orConditions };

        if (activeOnly) {
          whereClause.startTime = { lte: now };
          whereClause.endTime = { gte: now };
        }

        const [fetchedContests, total] = await Promise.all([
          req.prisma.contest.findMany({
            where: whereClause,
            orderBy: { startTime: 'desc' },
            skip,
            take: limit
          }),
          req.prisma.contest.count({ where: whereClause })
        ]);
        
        contestsData = fetchedContests;
        totalCount = total;
        // Cache global data for 60 seconds
        await redis.setex(globalCacheKey, 60, JSON.stringify({ contests: contestsData, total: totalCount }));
      }

      // Fetch user registrations for current contest set
      const contestIds = contestsData.map((c: any) => c.id);
      const userRegistrations = await req.prisma.contestRegistration.findMany({
        where: {
          userId: req.user!.id,
          contestId: { in: contestIds }
        },
        select: { contestId: true, isSubmitted: true, isTerminated: true }
      });
      const registrationMap = new Map();
      userRegistrations.forEach((r: any) => registrationMap.set(r.contestId, r));

      const formatted = contestsData.map((c: any) => {
        let status = 'UPCOMING';
        if (new Date(c.startTime) <= now && new Date(c.endTime) > now) status = 'ACTIVE';
        else if (new Date(c.endTime) <= now) status = 'ENDED';
        
        const reg = registrationMap.get(c.id);
        
        return { 
          ...c, 
          status,
          isRegistered: !!reg,
          isSubmitted: reg?.isSubmitted || false,
          isTerminated: reg?.isTerminated || false
        };
      });

      const responseData = {
        data: formatted,
        meta: { total: totalCount, page, limit, totalPages: Math.ceil(totalCount / limit) }
      };

      res.json(responseData);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getContest(req: Request, res: Response) {
    try {
      const contestId = req.params.id;
      const userId = req.user!.id;

      const [contest, registration] = await Promise.all([
        req.prisma.contest.findUnique({
          where: { id: contestId },
          include: {
            contestProblems: {
              include: {
                problem: {
                  select: {
                    id: true,
                    title: true,
                    statementMd: true,
                    difficulty: true,
                    cpuTimeLimit: true,
                    memoryLimit: true,
                    tags: true,
                    inputFormat: true,
                    outputFormat: true,
                    constraints: true,
                    explanation: true,
                    // explicitly DO NOT select testcases or solution code here for security
                    testcases: {
                      where: { isSample: true }
                    }
                  }
                }
              },
              orderBy: { ordering: 'asc' }
            }
          }
        }),
        req.prisma.contestRegistration.findUnique({
          where: { contestId_userId: { contestId, userId } }
        })
      ]);

      if (!contest) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Contest not found' } });
      }

      const now = new Date();
      const isEnded = new Date(contest.endTime) <= now;

      if (!registration && req.user!.role !== 'ADMIN' && req.user!.role !== 'SUPER_ADMIN' && !isEnded) {
        return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You must register for this contest to enter the arena' } });
      }
      if (registration && registration.isTerminated && req.user!.role !== 'ADMIN' && req.user!.role !== 'SUPER_ADMIN' && !isEnded) {
        return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Your contest session has been terminated due to proctoring violations.' } });
      }

      if (req.query.arena === 'true' && registration && registration.isSubmitted && req.user!.role !== 'ADMIN' && req.user!.role !== 'SUPER_ADMIN' && !isEnded) {
        return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You have already submitted this contest.' } });
      }

      // Enrich sample testcases across all problems and fetch user/problem submission stats concurrently
      const [, subs, problemSubmissionsCount] = await Promise.all([
        Promise.all(
          contest.contestProblems.map(async (cp: any) => {
            let samples = cp.problem.testcases.filter((tc: any) => tc.isSample).slice(0, 3);
            if (samples.length === 0) {
              samples = cp.problem.testcases.slice(0, 3);
            }

            cp.problem.testcases = (
              await Promise.all(
                samples.map(async (tc: any) => {
                  try {
                    const [input, expectedOutput] = await Promise.all([
                      getS3Text(tc.inputKey),
                      getS3Text(tc.outputKey)
                    ]);
                    return { ...tc, input, expectedOutput };
                  } catch {
                    return null;
                  }
                })
              )
            ).filter(Boolean);
          })
        ),
        req.prisma.submission.findMany({
          where: {
            contestId,
            userId,
            context: 'CONTEST'
          },
          select: { problemId: true, verdict: true, passedCount: true, totalCount: true }
        }),
        req.prisma.submission.groupBy({
          by: ['problemId'],
          where: { contestId, context: 'CONTEST' },
          _count: { problemId: true }
        })
      ]);

      const problemScores: Record<string, number> = {};
      for (const s of subs) {
        const cp = contest.contestProblems.find((p: any) => p.problemId === s.problemId);
        if (!cp) continue;
        let subScore = 0;
        if (s.verdict === 'AC') {
           subScore = cp.points;
        } else if (s.passedCount != null && s.totalCount != null && s.totalCount > 0) {
           subScore = Math.ceil((s.passedCount / s.totalCount) * cp.points);
        }
        problemScores[s.problemId] = Math.max(problemScores[s.problemId] || 0, subScore);
      }

      const solvedProblemIds = Array.from(new Set(subs.filter((s: any) => s.verdict === 'AC').map((s: any) => s.problemId)));

      const submissionsCount: Record<string, number> = {};
      problemSubmissionsCount.forEach((s: any) => {
        submissionsCount[s.problemId] = s._count.problemId;
      });

      res.json({ ...contest, solvedProblemIds, problemScores, registration, submissionsCount });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async submitContest(req: Request, res: Response) {
    try {
      const contestId = req.params.id;
      const userId = req.user!.id;
      
      const registration = await req.prisma.contestRegistration.findUnique({
        where: { contestId_userId: { contestId, userId } }
      });
      if (!registration) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Registration not found' } });
      }
      
      await req.prisma.contestRegistration.update({
        where: { contestId_userId: { contestId, userId } },
        data: { isSubmitted: true }
      });
      
      res.json({ message: 'Contest submitted successfully' });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listExternalContests(req: Request, res: Response) {
    try {
      const cacheKey = 'contests:external';

      let cached = null;
      try {
        cached = await redis.get(cacheKey);
      } catch (redisErr) {
        console.warn('Redis read failed, falling back to direct fetch:', redisErr);
      }

      if (cached) {
        return res.json(JSON.parse(cached));
      }

      if (!externalContestsInFlight) {
        externalContestsInFlight = (async () => {
          const [competeRes, atCoderRes] = await Promise.allSettled([
            fetchCompeteApiContests(),
            fetchAtCoderContests(),
          ]);

          const contests: any[] = [];
          if (competeRes.status === 'fulfilled') {
            contests.push(...competeRes.value);
          } else {
            console.error('Failed to fetch from competeapi:', competeRes.reason?.message || competeRes.reason);
          }

          if (atCoderRes.status === 'fulfilled') {
            contests.push(...atCoderRes.value);
          } else {
            console.error('Failed to fetch from AtCoder:', atCoderRes.reason?.message || atCoderRes.reason);
          }

          contests.sort((a, b) => a.startTime - b.startTime);

          try {
            await redis.setex(cacheKey, 3600, JSON.stringify(contests));
          } catch (redisErr) {
            console.warn('Redis write failed:', redisErr);
          }

          return contests;
        })().finally(() => {
          externalContestsInFlight = null;
        });
      }

      const contests = await externalContestsInFlight;
      res.json(contests);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
