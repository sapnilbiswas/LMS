import { Request, Response } from 'express';
import { z } from 'zod';
import { SubmissionService } from '../services/submission';
import { Judge0Service } from '../services/judge0';
import { getS3Text } from '../config/s3';
import { evaluateTestcaseResult } from '../utils/judgeEvaluation';

const RUN_TESTCASE_LIMIT = 3;

function formatRunResult(result: any, ctx: { input: string; expectedOutput: string | null; isCustom: boolean }) {
  const evaluated = ctx.isCustom || ctx.expectedOutput == null
    ? { verdict: result.status, passed: result.status?.id === 3 }
    : evaluateTestcaseResult(result, ctx.expectedOutput);

  const status = ctx.isCustom || ctx.expectedOutput == null
    ? result.status
    : { id: evaluated.verdict === 'AC' ? 3 : evaluated.verdict === 'WA' ? 4 : result.status?.id, description: evaluated.verdict === 'AC' ? 'Accepted' : evaluated.verdict === 'WA' ? 'Wrong Answer' : result.status?.description };

  return {
    status,
    passed: evaluated.passed ?? (result.status?.id === 3),
    time: result.time,
    memory: result.memory,
    stdout: result.stdout,
    stderr: result.stderr,
    compile_output: result.compile_output,
    input: ctx.input,
    expectedOutput: ctx.expectedOutput,
    isCustom: ctx.isCustom
  };
}

export class SubmissionController {
  static async submit(req: Request, res: Response) {
    try {
      const schema = z.object({
        problemId: z.string().min(1),
        contestId: z.string().optional(),
        language: z.string().min(1),
        judge0LangId: z.number().int().positive(),
        code: z.string().min(1).max(50000), // Max 50KB code length
      });
      const data = schema.parse(req.body);
      const userId = req.user!.id;
      let context: 'CONTEST' | 'PRACTICE' = data.contestId ? 'CONTEST' : 'PRACTICE';

      const prisma = req.prisma;

      // Access Gating
      if (context === 'CONTEST') {
        const contestId = data.contestId!;
        const contest = await prisma.contest.findUnique({
          where: { id: contestId },
          include: { contestProblems: true }
        });

        if (!contest) {
          return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Contest not found' } });
        }

        // Check if user is registered
        const registration = await prisma.contestRegistration.findUnique({
          where: { contestId_userId: { contestId, userId } }
        });
        if (!registration) {
          return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You are not registered for this contest' } });
        }
        const now = new Date();
        const isGloballyEnded = now >= contest.endTime;

        if (isGloballyEnded) {
          context = 'PRACTICE';
        }

        if (registration.isTerminated && !isGloballyEnded) {
          return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Your contest session has been terminated' } });
        }

        const personalEndTime = new Date(contest.endTime.getTime() - ((registration?.timePenaltySeconds || 0) * 1000));
        
        if (now < contest.startTime) {
          return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Contest has not started yet' } });
        }
        
        if (!isGloballyEnded && now > personalEndTime) {
          return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Your personal time limit has ended due to penalties' } });
        }

        // Check if problem is in contest
        const isProblemInContest = contest.contestProblems.some((cp: any) => cp.problemId === data.problemId);
        if (!isProblemInContest) {
          return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Problem is not part of this contest' } });
        }

        // Check if language is allowed
        if (contest.allowedLanguages && contest.allowedLanguages.length > 0 && !contest.allowedLanguages.includes(data.language.toLowerCase())) {
          return res.status(400).json({ error: { code: 'BAD_REQUEST', message: `Language ${data.language} is not allowed for this contest` } });
        }

      } else {
        // PRACTICE context
        const problem = await prisma.problem.findUnique({ where: { id: data.problemId } });
        if (!problem) {
          return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Problem not found' } });
        }

        const isAdmin = req.user?.role === 'ADMIN' || req.user?.role === 'SUPER_ADMIN';

        if (!isAdmin) {
          if (problem.visibility === 'DRAFT' || problem.visibility === 'READY') {
            return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Problem is not available for practice' } });
          }
          if (problem.visibility === 'CONTEST_ONLY') {
            const now = new Date();
            if (problem.lockedUntil && problem.lockedUntil > now) {
              return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Problem is locked until the contest ends' } });
            }
          }
        }
      }

      // Enqueue submission
      const submission = await SubmissionService.submitCode(req.prisma, {
        userId,
        problemId: data.problemId,
        contestId: data.contestId,
        language: data.language,
        judge0LangId: data.judge0LangId,
        code: data.code,
        context
      });

      // Invalidate submissions cache for this user
      const { redis } = require('../config/redis');
      const keys = await redis.keys(`submissions:list:${userId}:*`);
      if (keys.length > 0) {
        await redis.del(...keys);
      }

      res.status(202).json(submission);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listMySubmissions(req: Request, res: Response) {
    try {
      const contestId = req.query.contestId as string;
      const problemId = req.query.problemId as string;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;

      const where: any = { userId: req.user!.id };
      if (contestId) where.contestId = contestId;
      if (problemId) where.problemId = problemId;

      // Caching logic
      const { redis } = require('../config/redis');
      const cacheKey = `submissions:list:${req.user!.id}:${contestId || ''}:${problemId || ''}:${page}:${limit}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return res.json(JSON.parse(cached));
      }

      const [submissions, totalCount] = await Promise.all([
        req.prisma.submission.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
          include: {
            problem: { select: { title: true } }
          }
        }),
        req.prisma.submission.count({ where })
      ]);

      const responseData = {
        data: submissions,
        meta: { totalPages: Math.ceil(totalCount / limit) }
      };

      // Cache for 30 seconds to balance speed and data freshness
      await redis.setex(cacheKey, 30, JSON.stringify(responseData));

      res.json(responseData);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getSubmission(req: Request, res: Response) {
    try {
      const submission = await req.prisma.submission.findFirst({
        where: {
          id: req.params.id,
          userId: req.user!.id
        },
        include: {
          problem: { select: { id: true, title: true, slug: true } }
        }
      });

      if (!submission) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Submission not found' } });
      }

      let code: string | null = null;
      try {
        code = await getS3Text(submission.codeKey);
      } catch {
        code = null;
      }

      res.json({ ...submission, code });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async runCode(req: Request, res: Response) {
    try {
      const schema = z.object({
        problemId: z.string().min(1),
        language: z.string().min(1),
        judge0LangId: z.number().int().positive(),
        code: z.string().min(1).max(50000), // Max 50KB code length
        customInput: z.string().optional()
      });
      const data = schema.parse(req.body);
      
      const prisma = req.prisma;
      const problem = await prisma.problem.findUnique({
        where: { id: data.problemId }
      });

      if (!problem) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Problem not found' } });
      }

      let judge0Payloads: any[] = [];
      let testcaseContext: { isCustom: boolean; input: string; expectedOutput: string | null }[] = [];

      // If user provided custom input
      if (data.customInput !== undefined && data.customInput !== null) {
        judge0Payloads.push({
          source_code: data.code,
          language_id: data.judge0LangId,
          stdin: data.customInput,
          cpu_time_limit: problem.cpuTimeLimit || 2.0,
          memory_limit: problem.memoryLimit || 256000
        });
        testcaseContext.push({
          isCustom: true,
          input: data.customInput,
          expectedOutput: null
        });
      } else {
        let testcasesToRun = await prisma.testcase.findMany({
          where: { problemId: data.problemId, isSample: true },
          orderBy: { ordering: 'asc' },
          take: RUN_TESTCASE_LIMIT
        });

        if (testcasesToRun.length === 0) {
          testcasesToRun = await prisma.testcase.findMany({
            where: { problemId: data.problemId },
            orderBy: { ordering: 'asc' },
            take: RUN_TESTCASE_LIMIT
          });
        }

        const testcasePromises = testcasesToRun.map(async (tc: any) => {
          try {
            const [inputStr, outputStr] = await Promise.all([
              getS3Text(tc.inputKey),
              getS3Text(tc.outputKey)
            ]);

            return {
              payload: {
                source_code: data.code,
                language_id: data.judge0LangId,
                stdin: inputStr,
                expected_output: outputStr,
                cpu_time_limit: problem.cpuTimeLimit || 2.0,
                memory_limit: problem.memoryLimit || 256000
              },
              context: {
                isCustom: false,
                input: inputStr,
                expectedOutput: outputStr
              }
            };
          } catch (err) {
            console.error('Failed to load testcase from storage', tc.id, err);
            return null;
          }
        });

        const resolvedTestcases = await Promise.all(testcasePromises);
        
        for (const res of resolvedTestcases) {
          if (res) {
            judge0Payloads.push(res.payload);
            testcaseContext.push(res.context);
          }
        }
      }

      if (judge0Payloads.length === 0) {
        return res.status(400).json({
          error: { code: 'NO_TESTCASES', message: 'No testcases available to run against for this problem.' }
        });
      }

      const results = await Judge0Service.runSynchronousBatch(judge0Payloads);
      const formattedResults = results.map((r, i) => formatRunResult(r, testcaseContext[i]));

      res.json({ results: formattedResults });

    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      console.error(err);
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
