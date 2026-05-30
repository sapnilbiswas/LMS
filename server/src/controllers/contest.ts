import { Request, Response } from 'express';
import { z } from 'zod';
import { ContestService } from '../services/contest';
import { getS3Text } from '../config/s3';

export class ContestController {
  static async register(req: Request, res: Response) {
    try {
      const registration = await ContestService.registerUser(req.prisma, req.params.id as string, req.user!.id);
      res.status(201).json(registration);
    } catch (err: any) {
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: err.message } });
    }
  }

  static async listContests(req: Request, res: Response) {
    try {
      const activeOnly = req.query.active === 'true';
      const now = new Date();
      
      // A user can see public contests in their college
      // AND private contests where they are in the classroom
      
      const whereClause: any = {
        OR: [
          { isPublic: true },
          {
            classroom: {
              members: { some: { userId: req.user!.id } }
            }
          }
        ]
      };

      if (activeOnly) {
        whereClause.startTime = { lte: now };
        whereClause.endTime = { gte: now };
      }

      const contests = await req.prisma.contest.findMany({
        where: whereClause,
        orderBy: { startTime: 'desc' }
      });
      
      res.json(contests);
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
                  description: true,
                  statementMd: true,
                  difficulty: true,
                  cpuTimeLimit: true,
                  memoryLimit: true,
                  tags: true,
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

      // If private, ensure user is registered or in classroom
      if (!contest.isPublic) {
        // Simple check: user must be registered to view contest problems if it's private
        const registration = await req.prisma.contestRegistration.findUnique({
          where: { contestId_userId: { contestId, userId: req.user!.id } }
        });
        
        if (!registration && req.user!.role !== 'ADMIN' && req.user!.role !== 'SUPER_ADMIN') {
           return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not registered for this private contest' } });
        }
      }

      res.json(contest);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
