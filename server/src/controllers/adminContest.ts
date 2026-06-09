import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma as unscopedPrisma } from '../config/prisma';
import { ContestService } from '../services/contest';
import { LeaderboardService } from '../services/leaderboard';
import { getS3Text } from '../config/s3';

export class AdminContestController {
  static async listContests(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const skip = (page - 1) * limit;

      const [contests, total] = await Promise.all([
        req.prisma.contest.findMany({
          orderBy: { startTime: 'desc' },
          skip,
          take: limit,
          include: {
            _count: { select: { contestProblems: true, registrations: true, submissions: true } },
            classroom: { select: { name: true } }
          }
        }),
        req.prisma.contest.count()
      ]);

      const now = new Date();
      const formatted = contests.map((c: any) => {
        let status = 'UPCOMING';
        if (new Date(c.startTime) <= now && new Date(c.endTime) > now) status = 'ACTIVE';
        else if (new Date(c.endTime) <= now) status = 'ENDED';

        return {
          ...c,
          status,
          problemCount: c._count.contestProblems,
          registrationCount: c._count.registrations,
          submissionCount: c._count.submissions,
          classroomName: c.classroom?.name || null,
        };
      });

      res.json({
        data: formatted,
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) }
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getContest(req: Request, res: Response) {
    try {
      const contest = await unscopedPrisma.contest.findUnique({
        where: { id: req.params.id as string },
        include: { classroom: { select: { name: true } } }
      });
      if (!contest) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Contest not found' } });
      }

      if (req.user!.role !== 'SUPER_ADMIN') {
        if (contest.collegeId !== req.collegeId && !contest.isGlobal) {
          return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied' } });
        }
      }

      res.json(contest);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async createContest(req: Request, res: Response) {
    try {
      const schema = z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        startTime: z.string().datetime(),
        endTime: z.string().datetime(),
        scoringMode: z.enum(['ICPC', 'POINTS']).default('ICPC'),
        type: z.enum(['CONTEST', 'ASSIGNMENT']).default('CONTEST'),
        isPublic: z.boolean().default(false),
        isGlobal: z.boolean().default(false),
        isProctored: z.boolean().default(false),
        classroomId: z.string().optional(),
        allowedLanguages: z.array(z.string()).default(['cpp', 'python', 'java', 'javascript']),
        allowPaste: z.boolean().default(true)
      });
      const data = schema.parse(req.body);
      const contest = await ContestService.createContest(
        req.prisma,
        {
          collegeId: req.collegeId!,
          title: data.title,
          description: data.description,
          startTime: new Date(data.startTime),
          endTime: new Date(data.endTime),
          scoringMode: data.scoringMode,
          type: data.type,
          isPublic: data.isPublic,
          isGlobal: data.isGlobal,
          isProctored: data.isProctored,
          classroomId: data.classroomId,
          allowedLanguages: data.allowedLanguages,
          allowPaste: data.allowPaste,
          createdById: req.user!.id
        }
      );
      
      const { redis } = require('../config/redis');
      await redis.keys('contests:global:*').then((keys: string[]) => {
        if (keys.length > 0) redis.del(...keys);
      });

      res.status(201).json(contest);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ') } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async updateContest(req: Request, res: Response) {
    try {
      const schema = z.object({
        title: z.string().min(1).optional(),
        description: z.string().optional(),
        startTime: z.string().datetime().optional(),
        endTime: z.string().datetime().optional(),
        scoringMode: z.enum(['ICPC', 'POINTS']).optional(),
        type: z.enum(['CONTEST', 'ASSIGNMENT']).optional(),
        isPublic: z.boolean().optional(),
        isGlobal: z.boolean().optional(),
        isProctored: z.boolean().optional(),
        classroomId: z.string().optional(),
        allowedLanguages: z.array(z.string()).optional(),
        allowPaste: z.boolean().optional()
      });
      const data = schema.parse(req.body);
      
      const contest = await req.prisma.contest.findUnique({
        where: { id: req.params.id }
      });
      if (!contest) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Contest not found' } });
      }
      if (contest.createdById !== req.user!.id && req.user!.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You can only edit contests you have created' } });
      }

      const updated = await ContestService.updateContest(
        req.prisma,
        req.params.id as string,
        {
          title: data.title,
          description: data.description,
          startTime: data.startTime ? new Date(data.startTime) : undefined,
          endTime: data.endTime ? new Date(data.endTime) : undefined,
          scoringMode: data.scoringMode,
          type: data.type,
          isPublic: data.isPublic,
          isGlobal: data.isGlobal,
          isProctored: data.isProctored,
          classroomId: data.classroomId,
          allowedLanguages: data.allowedLanguages,
          allowPaste: data.allowPaste
        }
      );
      
      const { redis } = require('../config/redis');
      await redis.keys('contests:global:*').then((keys: string[]) => {
        if (keys.length > 0) redis.del(...keys);
      });

      res.json(updated);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ') } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listContestProblems(req: Request, res: Response) {
    try {
      const contestProblems = await req.prisma.contestProblem.findMany({
        where: { contestId: req.params.id },
        orderBy: { ordering: 'asc' },
        include: { problem: { select: { id: true, title: true, difficulty: true, slug: true } } }
      });
      res.json({ data: contestProblems });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async attachProblem(req: Request, res: Response) {
    try {
      const schema = z.object({
        problemId: z.string().min(1),
        label: z.string().min(1), // e.g. "A", "B"
        points: z.number().int().default(100),
        ordering: z.number().int()
      });
      const data = schema.parse(req.body);
      
      const cp = await ContestService.attachProblem(req.prisma, req.params.id as string, data.problemId, data);
      res.status(201).json(cp);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ') } });
      }
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: err.message } });
    }
  }

  static async detachProblem(req: Request, res: Response) {
    try {
      await ContestService.detachProblem(req.prisma, req.params.id as string, req.params.problemId as string);
      res.status(204).send();
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async deleteContest(req: Request, res: Response) {
    try {
      const contest = await req.prisma.contest.findUnique({
        where: { id: req.params.id }
      });

      if (!contest) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Contest not found' } });
      }

      if (contest.createdById !== req.user!.id && req.user!.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You can only delete contests you have created' } });
      }

      await req.prisma.contest.delete({
        where: { id: req.params.id }
      });

      const { redis } = require('../config/redis');
      await redis.keys('contests:global:*').then((keys: string[]) => {
        if (keys.length > 0) redis.del(...keys);
      });

      res.status(204).send();
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getLeaderboard(req: Request, res: Response) {
    try {
      const contestId = req.params.id as string;
      
      // Fetch the accurate, correctly-sorted leaderboard from the unified service
      const cachedBoard = await LeaderboardService.getLeaderboard(contestId, 10000);
      
      const users = await unscopedPrisma.user.findMany({
        where: { id: { in: cachedBoard.map(l => l.userId) } },
        select: {
          id: true, email: true,
          submissions: {
            where: { contestId, context: 'CONTEST' },
            select: { problemId: true, verdict: true, passedCount: true, totalCount: true }
          }
        }
      });
      
      const contestProblems = await unscopedPrisma.contestProblem.findMany({
        where: { contestId },
        select: { problemId: true, points: true }
      });
      const pointsMap = new Map();
      contestProblems.forEach((cp: any) => pointsMap.set(cp.problemId, cp.points));
      
      const userExtraData = new Map();
      users.forEach(user => {
        const bestScores = new Map<string, number>();
        user.submissions.forEach((s: any) => {
          const maxPoints = pointsMap.get(s.problemId) || 0;
          let subScore = 0;
          if (s.verdict === 'AC') {
            subScore = maxPoints;
          } else if (s.passedCount != null && s.totalCount != null && s.totalCount > 0) {
            subScore = Math.ceil((s.passedCount / s.totalCount) * maxPoints);
          }
          const currentMax = bestScores.get(s.problemId) || 0;
          if (subScore > currentMax) {
            bestScores.set(s.problemId, subScore);
          }
        });
        
        let solvedCount = 0;
        let dbTotalScore = 0;
        const problemScores: Record<string, number> = {};
        bestScores.forEach((sScore, pid) => {
          problemScores[pid] = sScore;
          dbTotalScore += sScore;
          if (sScore > 0 && sScore === (pointsMap.get(pid) || 0)) {
            solvedCount++;
          }
        });
        userExtraData.set(user.id, { email: user.email, solvedCount, problemScores, dbTotalScore });
      });

      const contest = await unscopedPrisma.contest.findUnique({
        where: { id: contestId },
        select: { scoringMode: true }
      });

      const leaderboard = cachedBoard.map(entry => {
        const extra = userExtraData.get(entry.userId) || { email: '', solvedCount: 0, problemScores: {}, dbTotalScore: 0 };
        
        let displayScore = entry.score;
        if (contest?.scoringMode === 'ICPC') {
          displayScore = Math.max(0, Math.ceil(entry.score / 10000000));
          if (entry.score === 0 && extra.solvedCount > 0) displayScore = extra.solvedCount;
        } else {
          if (entry.score === 0 && extra.dbTotalScore > 0) displayScore = extra.dbTotalScore;
        }

        return {
          ...entry,
          score: displayScore,
          email: extra.email,
          solvedCount: extra.solvedCount,
          problemScores: extra.problemScores
        };
      });

      // Sort by score descending again in case the fallback values change the order
      leaderboard.sort((a, b) => b.score - a.score);

      res.json(leaderboard);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async downloadLeaderboardCsv(req: Request, res: Response) {
    try {
      const contestId = req.params.id as string;
      const cachedBoard = await LeaderboardService.getLeaderboard(contestId, 10000);
      
      const users = await unscopedPrisma.user.findMany({
        where: { id: { in: cachedBoard.map(l => l.userId) } },
        select: {
          id: true, name: true, email: true,
          submissions: {
            where: { contestId, context: 'CONTEST' },
            select: { problemId: true, verdict: true, passedCount: true, totalCount: true, codeKey: true }
          }
        }
      });
      
      const contestProblems = await unscopedPrisma.contestProblem.findMany({
        where: { contestId },
        include: { problem: { select: { title: true } } },
        orderBy: { ordering: 'asc' }
      });
      
      const pointsMap = new Map();
      contestProblems.forEach((cp: any) => pointsMap.set(cp.problemId, cp.points));
      
      const userExtraData = new Map();
      users.forEach(user => {
        const bestScores = new Map<string, number>();
        const bestCodeKeys = new Map<string, string>();
        
        let dbTotalScore = 0;
        let solvedCount = 0;
        
        user.submissions.forEach((s: any) => {
          const maxPoints = pointsMap.get(s.problemId) || 0;
          let subScore = 0;
          if (s.verdict === 'AC') {
            subScore = maxPoints;
          } else if (s.passedCount != null && s.totalCount != null && s.totalCount > 0) {
            subScore = Math.ceil((s.passedCount / s.totalCount) * maxPoints);
          }
          const currentMax = bestScores.get(s.problemId) || -1;
          if (subScore > currentMax) {
            bestScores.set(s.problemId, subScore);
            bestCodeKeys.set(s.problemId, s.codeKey);
          }
        });
        
        bestScores.forEach((sScore, pid) => {
          dbTotalScore += sScore;
          if (sScore > 0 && sScore === (pointsMap.get(pid) || 0)) {
            solvedCount++;
          }
        });
        
        userExtraData.set(user.id, { bestScores, bestCodeKeys, email: user.email, dbTotalScore, solvedCount });
      });

      const contest = await unscopedPrisma.contest.findUnique({
        where: { id: contestId },
        select: { scoringMode: true }
      });

      let csvData = 'Rank,Participant Name,Email,Total Score,';
      contestProblems.forEach((cp: any) => {
        const safeTitle = cp.problem.title.replace(/"/g, '""');
        csvData += `"${safeTitle} (Score)","${safeTitle} (Code)",`;
      });
      csvData += '\n';

      let rank = 1;
      
      // Update scores with fallback and sort
      const updatedBoard = cachedBoard.map(entry => {
        const extra = userExtraData.get(entry.userId) || { dbTotalScore: 0, solvedCount: 0 };
        let displayScore = entry.score;
        if (contest?.scoringMode === 'ICPC') {
          displayScore = Math.max(0, Math.ceil(entry.score / 10000000));
          if (entry.score === 0 && extra.solvedCount > 0) displayScore = extra.solvedCount;
        } else {
          if (entry.score === 0 && extra.dbTotalScore > 0) displayScore = extra.dbTotalScore;
        }
        return { ...entry, score: displayScore };
      });
      
      updatedBoard.sort((a, b) => b.score - a.score);

      for (const entry of updatedBoard) {
        const extra = userExtraData.get(entry.userId) || { bestScores: new Map(), bestCodeKeys: new Map(), email: '' };
        const safeName = (entry.name || '').replace(/"/g, '""');
        const safeEmail = (extra.email || '').replace(/"/g, '""');
        
        csvData += `"${rank}","${safeName}","${safeEmail}","${entry.score}",`;
        
        const codes = await Promise.all(contestProblems.map(async (cp: any) => {
          const codeKey = extra.bestCodeKeys.get(cp.problemId);
          if (!codeKey) return '';
          try {
            return await getS3Text(codeKey);
          } catch {
            return 'Error fetching code';
          }
        }));

        contestProblems.forEach((cp: any, idx: number) => {
          const score = extra.bestScores.get(cp.problemId) || 0;
          const safeCode = codes[idx].replace(/"/g, '""');
          csvData += `"${score}","${safeCode}",`;
        });

        csvData += '\n';
        rank++;
      }

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="contest_${contestId}_leaderboard.csv"`);
      res.status(200).send(csvData);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listSubmissions(req: Request, res: Response) {
    try {
      const contestId = req.params.id;
      const submissions = await req.prisma.submission.findMany({
        where: { contestId },
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { name: true, email: true } },
          problem: { select: { title: true } }
        }
      });
      res.json(submissions);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getSubmissionCode(req: Request, res: Response) {
    try {
      const submissionId = req.params.submissionId;
      const submission = await req.prisma.submission.findUnique({
        where: { id: submissionId }
      });
      if (!submission) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Submission not found' } });
      }
      
      const code = await getS3Text(submission.codeKey);
      res.json({ code });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async revokeTermination(req: Request, res: Response) {
    try {
      const { id: contestId, userId } = req.params;

      const reg = await req.prisma.contestRegistration.findUnique({
        where: { contestId_userId: { contestId, userId } }
      });

      if (!reg) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Registration not found' } });
      }

      await req.prisma.contestRegistration.update({
        where: { contestId_userId: { contestId, userId } },
        data: {
          isTerminated: false,
          proctorViolations: Math.max(0, reg.proctorViolations - 1), // Give them one more chance
          timePenaltySeconds: Math.max(0, reg.timePenaltySeconds - 600), // Reduce 10 min penalty
          scorePenalty: Math.max(0, reg.scorePenalty - 15) // Reduce 15 mark penalty
        }
      });

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async revokeSubmission(req: Request, res: Response) {
    try {
      const { id: contestId, userId } = req.params;

      const reg = await req.prisma.contestRegistration.findUnique({
        where: { contestId_userId: { contestId, userId } }
      });

      if (!reg) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Registration not found' } });
      }

      await req.prisma.contestRegistration.update({
        where: { contestId_userId: { contestId, userId } },
        data: { isSubmitted: false }
      });

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listParticipants(req: Request, res: Response) {
    try {
      const contestId = req.params.id;
      const participants = await req.prisma.contestRegistration.findMany({
        where: { contestId },
        include: {
          user: { select: { name: true, email: true } }
        },
        orderBy: { registeredAt: 'asc' }
      });
      res.json(participants);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async allocateExtraTime(req: Request, res: Response) {
    try {
      const { id: contestId, userId } = req.params;
      const { minutes } = req.body;

      if (!minutes || typeof minutes !== 'number') {
        return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Invalid minutes' } });
      }

      const reg = await req.prisma.contestRegistration.findUnique({
        where: { contestId_userId: { contestId, userId } }
      });

      if (!reg) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Registration not found' } });
      }

      await req.prisma.contestRegistration.update({
        where: { contestId_userId: { contestId, userId } },
        data: {
          timePenaltySeconds: reg.timePenaltySeconds - (minutes * 60),
          isTerminated: false // Auto-revoke termination if they are granted extra time
        }
      });

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
