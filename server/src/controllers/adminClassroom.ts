import { Request, Response } from 'express';
import { z } from 'zod';
import { ClassroomService } from '../services/classroom';

export class AdminClassroomController {
  static async createClassroom(req: Request, res: Response) {
    try {
      const schema = z.object({
        name: z.string().min(1),
      });
      const data = schema.parse(req.body);
      const classroom = await ClassroomService.createClassroom(
        req.prisma,
        {
          collegeId: req.collegeId!,
          name: data.name,
          createdById: req.user!.id
        }
      );
      res.status(201).json(classroom);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listClassrooms(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const skip = (page - 1) * limit;

      const [classrooms, total] = await Promise.all([
        req.prisma.classroom.findMany({
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          include: { _count: { select: { members: true } } }
        }),
        req.prisma.classroom.count()
      ]);
      res.json({
        data: classrooms,
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) }
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
