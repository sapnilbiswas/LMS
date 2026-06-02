import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma as unscopedPrisma } from '../config/prisma';
import { ContestService } from '../services/contest';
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
        classroomId: z.string().optional()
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
          createdById: req.user!.id
        }
      );
      res.status(201).json(contest);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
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
        classroomId: z.string().optional()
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
          classroomId: data.classroomId
        }
      );
      res.json(updated);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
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
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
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

      res.status(204).send();
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getLeaderboard(req: Request, res: Response) {
    try {
      const contestId = req.params.id as string;
      // Get all users who have submitted to this contest using unscoped Prisma 
      // so we don't accidentally hide students with a different or null collegeId.
      const users = await unscopedPrisma.user.findMany({
        where: { submissions: { some: { contestId } } },
        select: {
          id: true, name: true, email: true,
          submissions: {
            where: { contestId },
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

      const leaderboard = users.map((user: any) => {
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
        
        let score = 0;
        let solvedCount = 0;
        bestScores.forEach((sScore, pid) => {
          score += sScore;
          if (sScore > 0 && sScore === (pointsMap.get(pid) || 0)) {
            solvedCount++;
          }
        });

        return {
          userId: user.id,
          name: user.name,
          email: user.email,
          solvedCount,
          score
        };
      }).sort((a: any, b: any) => b.score - a.score || b.solvedCount - a.solvedCount);

      res.json(leaderboard);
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
