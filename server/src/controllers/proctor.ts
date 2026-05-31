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

      // Apply penalties for major violations
      let updatedReg = reg;
      if (data.type === 'TAB_BLUR' || data.type === 'FULLSCREEN_EXIT') {
        const newViolations = reg.proctorViolations + 1;
        const isTerminated = newViolations >= 3;
        
        updatedReg = await req.prisma.contestRegistration.update({
          where: { contestId_userId: { contestId, userId } },
          data: {
            proctorViolations: newViolations,
            timePenaltySeconds: reg.timePenaltySeconds + 600, // 10 minutes
            scorePenalty: reg.scorePenalty + 15,
            isTerminated
          }
        });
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
      
      const where: any = { contestId };
      if (userId) where.userId = userId;

      const events = await req.prisma.proctorEvent.findMany({
        where,
        orderBy: { createdAt: 'desc' },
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

      await req.prisma.contestRegistration.update({
        where: { contestId_userId: { contestId, userId } },
        data: { lastHeartbeatAt: new Date() }
      });

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
