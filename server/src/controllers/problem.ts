import { Request, Response } from 'express';
import { Difficulty } from '@prisma/client';
import { getS3Text } from '../config/s3';

export class ProblemController {
  static async listProblems(req: Request, res: Response) {
    try {
      const q = req.query.q as string;
      const difficulty = req.query.difficulty as Difficulty;
      const tagsStr = req.query.tags as string;
      
      const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
      const limit = Math.max(1, Math.min(100, parseInt((req.query.limit as string) || '20', 10)));
      const skip = (page - 1) * limit;

      const where: any = {
        OR: [
          { visibility: 'PUBLIC' },
          { 
            visibility: 'CONTEST_ONLY', 
            lockedUntil: { lte: new Date() } 
          }
        ]
      };

      if (q) {
        where.title = { contains: q, mode: 'insensitive' };
      }
      
      if (difficulty) {
        where.difficulty = difficulty;
      }
      
      if (tagsStr) {
        const tags = tagsStr.split(',').map(t => t.trim()).filter(Boolean);
        if (tags.length > 0) {
          where.tags = { hasSome: tags };
        }
      }

      const [problems, total] = await Promise.all([
        req.prisma.problem.findMany({
          where,
          select: {
            id: true,
            displayId: true,
            title: true,
            slug: true,
            difficulty: true,
            tags: true,
            cpuTimeLimit: true,
            memoryLimit: true,
            // DO NOT select statementMd or editorialMd in the list view to save bandwidth
          },
          orderBy: { displayId: 'asc' },
          skip,
          take: limit
        }),
        req.prisma.problem.count({ where })
      ]);

      const problemIds = problems.map((p: any) => p.id);
      const submissions = await req.prisma.submission.findMany({
        where: {
          problemId: { in: problemIds },
          userId: req.user!.id
        },
        select: {
          problemId: true,
          verdict: true
        }
      });

      const statusMap = new Map();
      for (const sub of submissions) {
        if (sub.verdict === 'AC') {
          statusMap.set(sub.problemId, 'SOLVED');
        } else if (statusMap.get(sub.problemId) !== 'SOLVED') {
          statusMap.set(sub.problemId, 'ATTEMPTED');
        }
      }

      const enrichedProblems = problems.map((p: any) => ({
        ...p,
        status: statusMap.get(p.id) || null
      }));

      res.json({
        data: enrichedProblems,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        }
      });

    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getProblem(req: Request, res: Response) {
    try {
      const { slug } = req.params;
      
      const problem = await req.prisma.problem.findFirst({
        where: {
          AND: [
            {
              OR: [
                { id: slug },
                { slug }
              ]
            },
            {
              OR: [
                { visibility: 'PUBLIC' },
                { 
                  visibility: 'CONTEST_ONLY', 
                  lockedUntil: { lte: new Date() } 
                }
              ]
            }
          ]
        },
        // We select the statementMd here, but NEVER the testcases.
        // Testcases are only fetched by the JudgeWorker.
        select: {
          id: true,
          displayId: true,
          title: true,
          slug: true,
          statementMd: true,
          difficulty: true,
          tags: true,
          cpuTimeLimit: true,
          memoryLimit: true,
          inputFormat: true,
          outputFormat: true,
          constraints: true,
          explanation: true,
          editorialMd: true // Note: You might want to hide editorial if the user hasn't solved it yet, depending on product rules.
        }
      });

      if (!problem) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Problem not found or not available for practice.' } });
      }

      let sampleTestcases = await req.prisma.testcase.findMany({
        where: { problemId: problem.id, isSample: true },
        orderBy: { ordering: 'asc' },
        take: 3
      });

      if (sampleTestcases.length === 0) {
        sampleTestcases = await req.prisma.testcase.findMany({
          where: { problemId: problem.id },
          orderBy: { ordering: 'asc' },
          take: 3
        });
      }

      const testcases = (
        await Promise.all(
          sampleTestcases.map(async (tc: any) => {
            try {
              const [input, expectedOutput] = await Promise.all([
                getS3Text(tc.inputKey),
                getS3Text(tc.outputKey)
              ]);
              return { id: tc.id, ordering: tc.ordering, isSample: tc.isSample, input, expectedOutput };
            } catch {
              return null;
            }
          })
        )
      ).filter(Boolean);

      res.json({ ...problem, testcases });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
