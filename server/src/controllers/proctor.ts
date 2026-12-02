import { Request, Response } from 'express';
import { z } from 'zod';
import { ProctorEventType } from '@prisma/client';

export class ProctorController {
  static async logEvent(req: Request, res: Response) {
    try {
      const schema = z.object({
        type: z.nativeEnum(ProctorEventType),
        meta: z.any().optional()
      });
      const data = schema.parse(req.body);
      const contestId = req.params.id;
      const userId = req.user!.id;

      // Verify contest registration
      const reg = await req.prisma.contestRegistration.findUnique({
        where: { contestId_userId: { contestId, userId } }
      });
      if (!reg) {
        return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Not registered for this contest' } });
      }

      const event = await req.prisma.proctorEvent.create({
        data: {
          contestId,
          userId,
          type: data.type,
          meta: data.meta
        }
      });

      // Apply penalties atomically for major violations to prevent lost updates
      let updatedReg = reg;
      if (data.type === 'TAB_BLUR' || data.type === 'FULLSCREEN_EXIT') {
        updatedReg = await req.prisma.contestRegistration.update({
          where: { contestId_userId: { contestId, userId } },
          data: {
            proctorViolations: { increment: 1 },
            timePenaltySeconds: { increment: 600 }, // 10 minutes
            scorePenalty: { increment: 15 },
          }
        });

        if (updatedReg.proctorViolations >= 3 && !updatedReg.isTerminated) {
          await req.prisma.contestRegistration.updateMany({
            where: {
              contestId,
              userId,
              proctorViolations: { gte: 3 },
              isTerminated: false,
            },
            data: { isTerminated: true },
          });
          updatedReg = { ...updatedReg, isTerminated: true };
        }
      }

      res.status(201).json({ event, registration: updatedReg });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listContestEvents(req: Request, res: Response) {
    try {
      const contestId = req.params.id;
      const userId = req.query.userId as string;
      const limit = Math.max(1, Math.min(500, parseInt(req.query.limit as string, 10) || 200));
      
      const where: any = { contestId };
      if (userId) where.userId = userId;

      const events = await req.prisma.proctorEvent.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        include: {
          user: { select: { name: true, email: true } }
        }
      });
      
      res.json(events);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async heartbeat(req: Request, res: Response) {
    try {
      const contestId = req.params.id;
      const userId = req.user!.id;

      const result = await req.prisma.contestRegistration.updateMany({
        where: { contestId, userId },
        data: { lastHeartbeatAt: new Date() }
      });

      if (result.count === 0) {
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Contest registration not found' } });
      }

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
