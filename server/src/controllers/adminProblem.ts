import { Request, Response } from 'express';
import { z } from 'zod';
import { ProblemService } from '../services/problem';
import { toProblemDto } from '../views';

export class AdminProblemController {
  static async createProblem(req: Request, res: Response) {
    try {
      const schema = z.object({
        title: z.string().min(1),
        statementMd: z.string().min(1),
        difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
        tags: z.array(z.string()).default([]),
        cpuTimeLimit: z.number().int().positive().optional(),
        memoryLimit: z.number().int().positive().optional(),
        constraints: z.string().nullable().optional(),
        inputFormat: z.string().nullable().optional(),
        outputFormat: z.string().nullable().optional(),
        explanation: z.string().nullable().optional(),
      });
      const data = schema.parse(req.body);
      const problem = await ProblemService.createProblem(
        req.prisma,
        req.user!.id,
        req.collegeId!, // Scope the problem to the admin's college
        data
      );
      res.status(201).json(toProblemDto(problem));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      console.error("ADMIN PROBLEM CREATE ERROR:", err); 
      const statusCode = err.message && err.message.includes('already exists') ? 400 : 500;
      res.status(statusCode).json({ error: { code: statusCode === 400 ? 'BAD_REQUEST' : 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listProblems(req: Request, res: Response) {
    try {
      const status = req.query.status as any;
      const tag = req.query.tag as string;
      const q = req.query.q as string;
      const difficulty = req.query.difficulty as any;
      const page = parseInt(req.query.page as string) || 1;
      
      const { data, meta } = await ProblemService.listProblems(req.prisma, { status, tag, q, difficulty }, page);
      res.json({ data: data.map(toProblemDto), meta });
    } catch (err: any) {
      console.error("ADMIN PROBLEM CREATE ERROR:", err); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getProblem(req: Request, res: Response) {
    try {
      const problem = await ProblemService.getProblem(req.prisma, req.params.id as string);
      res.json(toProblemDto(problem));
    } catch (err: any) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: err.message } });
    }
  }

  static async updateProblem(req: Request, res: Response) {
    try {
      const schema = z.object({
        title: z.string().optional(),
        statementMd: z.string().optional(),
        difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).optional(),
        tags: z.array(z.string()).optional(),
        editorialMd: z.string().nullable().optional(),
        cpuTimeLimit: z.number().int().positive().optional(),
        memoryLimit: z.number().int().positive().optional(),
        constraints: z.string().nullable().optional(),
        inputFormat: z.string().nullable().optional(),
        outputFormat: z.string().nullable().optional(),
        explanation: z.string().nullable().optional(),
      });
      const data = schema.parse(req.body);
      const problem = await ProblemService.updateProblem(req.prisma, req.params.id as string, data);
      res.json(toProblemDto(problem));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      console.error("ADMIN PROBLEM CREATE ERROR:", err); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async uploadTestcases(req: Request, res: Response) {
    try {
      const schema = z.object({
        cases: z.array(z.object({
          input: z.string(),
          output: z.string(),
          isSample: z.boolean().optional()
        })).min(1)
      });
      const data = schema.parse(req.body);
      
      const count = await ProblemService.uploadTestcasesFromJson(req.prisma, req.params.id as string, data.cases);
      res.json({ count });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      console.error("ADMIN PROBLEM CREATE ERROR:", err); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async validateProblem(req: Request, res: Response) {
    try {
      const problem = await ProblemService.validateProblem(req.prisma, req.params.id as string);
      res.json({ visibility: problem.visibility });
    } catch (err: any) {
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: err.message } });
    }
  }

  static async publishProblem(req: Request, res: Response) {
    try {
      const schema = z.object({ scheduleAt: z.string().datetime().optional() });
      const data = schema.parse(req.body);
      const scheduleDate = data.scheduleAt ? new Date(data.scheduleAt) : undefined;
      
      const problem = await ProblemService.publishProblem(req.prisma, req.params.id as string, scheduleDate);
      res.json(toProblemDto(problem));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      console.error("ADMIN PROBLEM PUBLISH ERROR:", err); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async unpublishProblem(req: Request, res: Response) {
    try {
      const problem = await ProblemService.unpublishProblem(req.prisma, req.params.id as string);
      res.json(toProblemDto(problem));
    } catch (err: any) {
      console.error("ADMIN PROBLEM UNPUBLISH ERROR:", err); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async archiveProblem(req: Request, res: Response) {
    try {
      const problem = await ProblemService.archiveProblem(req.prisma, req.params.id as string);
      res.json(toProblemDto(problem));
    } catch (err: any) {
      console.error("ADMIN PROBLEM ARCHIVE ERROR:", err); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async deleteProblem(req: Request, res: Response) {
    try {
      await ProblemService.deleteProblem(req.prisma, req.params.id as string, req.user!.id, req.user!.role);
      res.json({ success: true });
    } catch (err: any) {
      console.error("ADMIN PROBLEM DELETE ERROR:", err);
      const statusCode = err.message === 'You can only delete problems you created' ? 403 : 500;
      res.status(statusCode).json({ error: { code: statusCode === 403 ? 'FORBIDDEN' : 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
