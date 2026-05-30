import { Request, Response } from 'express';
import { z } from 'zod';
import { ContestService } from '../services/contest';

export class AdminContestController {
  static async listContests(req: Request, res: Response) {
    try {
      const contests = await req.prisma.contest.findMany({
        orderBy: { startTime: 'desc' },
        include: {
          _count: { select: { contestProblems: true, registrations: true, submissions: true } },
          classroom: { select: { name: true } }
        }
      });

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

      res.json({ data: formatted });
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
        isPublic: z.boolean().default(false),
        isGlobal: z.boolean().default(false),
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
          isPublic: data.isPublic,
          isGlobal: data.isGlobal,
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
}
