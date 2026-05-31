import { Request, Response } from 'express';
import { z } from 'zod';
import { SuperAdminService } from '../services/superAdmin';
import { toCollegeDto, toUserDto, toProblemDto } from '../views';

export class SuperAdminController {
  static async createCollege(req: Request, res: Response) {
    try {
      const schema = z.object({
        name: z.string().min(1),
        slug: z.string().min(1),
      });
      const data = schema.parse(req.body);
      const college = await SuperAdminService.createCollege(data);
      res.status(201).json(toCollegeDto(college));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listColleges(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = Math.min(1000, parseInt(req.query.limit as string) || 20);
      const skip = (page - 1) * limit;

      const [colleges, total] = await Promise.all([
        req.prisma.college.findMany({ orderBy: { createdAt: 'desc' }, skip, take: limit }),
        req.prisma.college.count()
      ]);
      res.json({
        data: colleges.map(toCollegeDto),
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) }
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async updateCollege(req: Request, res: Response) {
    try {
      const schema = z.object({
        name: z.string().optional(),
        status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
      });
      const data = schema.parse(req.body);
      const college = await SuperAdminService.updateCollege(req.params.id as string, data);
      res.json(toCollegeDto(college));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async provisionAdmin(req: Request, res: Response) {
    try {
      const schema = z.object({
        email: z.string().email(),
        name: z.string().min(1),
        password: z.string().min(6),
      });
      const data = schema.parse(req.body);
      const adminUser = await SuperAdminService.provisionAdmin(req.params.id as string, data);
      res.status(201).json(toUserDto(adminUser));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getAnalytics(req: Request, res: Response) {
    try {
      const analytics = await SuperAdminService.getCrossTenantAnalytics();
      res.json(analytics);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async createGlobalProblem(req: Request, res: Response) {
    try {
      const schema = z.object({
        title: z.string().min(1),
        statementMd: z.string().min(1),
        difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
        tags: z.array(z.string()).default([]),
        cpuTimeLimit: z.number().int().positive().optional(),
        memoryLimit: z.number().int().positive().optional(),
      });
      const data = schema.parse(req.body);
      
      // Global problem means collegeId = null
      // We import ProblemService dynamically or use it directly
      const { ProblemService } = require('../services/problem');
      const problem = await ProblemService.createProblem(
        req.prisma,
        req.user!.id,
        null, // collegeId = null
        data
      );
      res.status(201).json(toProblemDto(problem));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listProblems(req: Request, res: Response) {
    try {
      const q = req.query.q as string;
      const page = parseInt(req.query.page as string) || 1;
      const limit = 20;
      const skip = (page - 1) * limit;

      const where: any = {};
      if (q) where.title = { contains: q, mode: 'insensitive' };

      const [problems, total] = await Promise.all([
        req.prisma.problem.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit
        }),
        req.prisma.problem.count({ where })
      ]);

      res.json({
        data: problems.map(toProblemDto),
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) }
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async deleteProblem(req: Request, res: Response) {
    try {
      const { ProblemService } = require('../services/problem');
      await ProblemService.deleteProblem(req.prisma, req.params.id as string, req.user!.id, req.user!.role);
      res.status(204).send();
    } catch (err: any) {
      const statusCode = err.message === 'You can only delete problems you created' ? 403 : 500;
      res.status(statusCode).json({ error: { code: statusCode === 403 ? 'FORBIDDEN' : 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listContests(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = 20;
      const skip = (page - 1) * limit;

      const [contests, total] = await Promise.all([
        req.prisma.contest.findMany({
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          include: {
            college: { select: { name: true } }
          }
        }),
        req.prisma.contest.count()
      ]);

      res.json({
        data: contests,
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) }
      });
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

      await req.prisma.contest.delete({
        where: { id: req.params.id }
      });

      res.status(204).send();
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listStudents(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = 20;
      const skip = (page - 1) * limit;

      const [students, total] = await Promise.all([
        req.prisma.user.findMany({
          where: { role: 'USER' },
          include: { college: true },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit
        }),
        req.prisma.user.count({ where: { role: 'USER' } })
      ]);

      res.json({
        data: students.map((u: any) => ({
          ...toUserDto(u),
          collegeName: u.college?.name || 'Unassigned',
          collegeSlug: u.college?.slug || ''
        })),
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) }
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getStudentDetail(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const student = await req.prisma.user.findUnique({
        where: { id },
        include: { college: true }
      });
      if (!student || student.role !== 'USER') {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Student not found.' } });
      }

      // Fetch all submissions for the student
      const submissions = await req.prisma.submission.findMany({
        where: { userId: id },
        include: {
          problem: {
            select: {
              id: true,
              title: true,
              difficulty: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      // Get count of unique problems solved (verdict === 'AC')
      const solvedSubmissions = submissions.filter((s: any) => s.verdict === 'AC');
      const uniqueSolvedProblemIds = Array.from(new Set(solvedSubmissions.map((s: any) => s.problemId)));

      // Calculate breakdown of solved problems
      let easySolved = 0, mediumSolved = 0, hardSolved = 0;
      const solvedProblems = await req.prisma.problem.findMany({
        where: {
          id: { in: uniqueSolvedProblemIds }
        },
        select: {
          difficulty: true
        }
      });
      solvedProblems.forEach((p: any) => {
        if (p.difficulty === 'EASY') easySolved++;
        else if (p.difficulty === 'MEDIUM') mediumSolved++;
        else if (p.difficulty === 'HARD') hardSolved++;
      });

      // Count all active problems in DB for progress circular ring
      const totalProblemsCount = await req.prisma.problem.count({
        where: {
          OR: [
            { visibility: 'PUBLIC' },
            { visibility: 'CONTEST_ONLY' },
            { visibility: 'READY' }
          ]
        }
      });

      // Also get counts by difficulty for all problems
      const allProblems = await req.prisma.problem.findMany({
        where: {
          OR: [
            { visibility: 'PUBLIC' },
            { visibility: 'CONTEST_ONLY' },
            { visibility: 'READY' }
          ]
        },
        select: {
          difficulty: true
        }
      });
      let easyTotal = 0, mediumTotal = 0, hardTotal = 0;
      allProblems.forEach((p: any) => {
        if (p.difficulty === 'EASY') easyTotal++;
        else if (p.difficulty === 'MEDIUM') mediumTotal++;
        else if (p.difficulty === 'HARD') hardTotal++;
      });

      res.json({
        user: {
          ...toUserDto(student),
          collegeName: student.college?.name || 'Unassigned',
          collegeSlug: student.college?.slug || ''
        },
        submissions,
        stats: {
          totalSolved: uniqueSolvedProblemIds.length,
          easySolved,
          mediumSolved,
          hardSolved,
          easyTotal,
          mediumTotal,
          hardTotal,
          totalProblemsCount,
          totalSubmissionsCount: submissions.length
        }
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listAdmins(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = 20;
      const skip = (page - 1) * limit;

      const [admins, total] = await Promise.all([
        req.prisma.user.findMany({
          where: { role: 'ADMIN' },
          include: { college: true },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit
        }),
        req.prisma.user.count({ where: { role: 'ADMIN' } })
      ]);

      res.json({
        data: admins.map((admin: any) => ({
          ...toUserDto(admin),
          collegeName: admin.college?.name || 'Global',
          collegeSlug: admin.college?.slug || ''
        })),
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) }
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async createAdmin(req: Request, res: Response) {
    try {
      const schema = z.object({
        email: z.string().email(),
        name: z.string().min(1),
        password: z.string().min(6),
        collegeId: z.string().optional()
      });
      const data = schema.parse(req.body);
      const adminUser = await SuperAdminService.createAdmin(data);
      res.status(201).json(toUserDto(adminUser));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async deleteAdmin(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await SuperAdminService.deleteAdmin(id as string);
      res.status(204).send();
    } catch (err: any) {
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: err.message } });
    }
  }
}

