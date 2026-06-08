import { Request, Response } from 'express';
import { z } from 'zod';
import { ContestService } from '../services/contest';
import { getS3Text } from '../config/s3';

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
      const { redis } = require('../config/redis');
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
      
      const contest = await req.prisma.contest.findUnique({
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
      });

      if (!contest) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Contest not found' } });
      }

      // Enrich sample testcases with actual input/output content (max 3 per problem)
      for (const cp of contest.contestProblems) {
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
      }

      // Ensure user is registered to view the contest
      const registration = await req.prisma.contestRegistration.findUnique({
        where: { contestId_userId: { contestId, userId: req.user!.id } }
      });
      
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

      // Fetch user's solved problems for this contest (excluding practice submissions)
      const subs = await req.prisma.submission.findMany({
        where: { 
          contestId, 
          userId: req.user!.id,
          context: 'CONTEST'
        },
        select: { problemId: true, verdict: true, passedCount: true, totalCount: true }
      });
      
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

      const problemSubmissionsCount = await req.prisma.submission.groupBy({
        by: ['problemId'],
        where: { contestId, context: 'CONTEST' },
        _count: { problemId: true }
      });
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
}
