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

      // Caching logic
      const { redis } = require('../config/redis');
      const cacheKey = `problems:list:${req.user!.id}:${page}:${limit}:${q || ''}:${difficulty || ''}:${tagsStr || ''}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(JSON.parse(cached));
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
            submissions: {
              where: { userId: req.user!.id },
              select: { verdict: true }
            }
          },
          orderBy: { displayId: 'asc' },
          skip,
          take: limit
        }),
        req.prisma.problem.count({ where })
      ]);

      const enrichedProblems = problems.map((p: any) => {
        let status = null;
        if (p.submissions && p.submissions.length > 0) {
          const hasAC = p.submissions.some((s: any) => s.verdict === 'AC');
          status = hasAC ? 'SOLVED' : 'ATTEMPTED';
        }
        
        // Remove the raw submissions array from the output to save bandwidth
        const { submissions, ...rest } = p;
        
        return {
          ...rest,
          status
        };
      });

      const responseData = {
        data: enrichedProblems,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        }
      };

      await redis.setex(cacheKey, 60, JSON.stringify(responseData));
      res.json(responseData);

    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getProblem(req: Request, res: Response) {
    try {
      const { slug } = req.params;

      // Caching logic
      const { redis } = require('../config/redis');
      const cacheKey = `problem:detail:${slug}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(JSON.parse(cached));
      }
      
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

      const responseData = { ...problem, testcases };
      await redis.setex(cacheKey, 300, JSON.stringify(responseData)); // Cache for 5 minutes
      res.json(responseData);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
