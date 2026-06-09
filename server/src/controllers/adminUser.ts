import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { invalidateLeaderboardCache } from '../utils/cache';

export class AdminUserController {
  static async getPendingUsers(req: Request, res: Response) {
    try {
      const collegeId = req.user!.collegeId;
      if (!collegeId) {
        return res.status(403).json({ error: { message: 'Admin must belong to a college' } });
      }

      const users = await prisma.user.findMany({
        where: { collegeId, approvalStatus: 'PENDING' },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          approvalStatus: true,
        },
        orderBy: { createdAt: 'desc' }
      });

      res.json(users);
    } catch (err: any) {
      res.status(500).json({ error: { message: err.message } });
    }
  }

  static async approveUser(req: Request, res: Response) {
    try {
      const userId = req.params.userId as string;
      const collegeId = req.user!.collegeId as string;
      
      const user = await prisma.user.updateMany({
        where: { id: userId, collegeId, approvalStatus: 'PENDING' },
        data: { approvalStatus: 'APPROVED' }
      });

      if (user.count === 0) {
        return res.status(404).json({ error: { message: 'User not found or not pending' } });
      }

      await invalidateLeaderboardCache(collegeId);

      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: { message: err.message } });
    }
  }

  static async rejectUser(req: Request, res: Response) {
    try {
      const userId = req.params.userId as string;
      const collegeId = req.user!.collegeId as string;
      
      const user = await prisma.user.updateMany({
        where: { id: userId, collegeId, approvalStatus: 'PENDING' },
        data: { approvalStatus: 'REJECTED' }
      });

      if (user.count === 0) {
        return res.status(404).json({ error: { message: 'User not found or not pending' } });
      }

      res.json({ message: 'User rejected successfully', user });
    } catch (error) {
      console.error('Reject user error:', error);
      res.status(500).json({ error: 'Failed to reject user' });
    }
  }

  static async getStudents(req: Request, res: Response) {
    try {
      const collegeId = req.user!.collegeId;
      if (!collegeId) {
        return res.status(403).json({ error: 'Admin must belong to a college' });
      }

      const students = await prisma.user.findMany({
        where: {
          collegeId,
          role: 'USER',
          approvalStatus: 'APPROVED',
        },
        include: {
          leetCodeProfile: true,
          codeforcesProfile: true,
          codeChefProfile: true,
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      res.json(students);
    } catch (error: any) {
      console.error('Get students error:', error);
      res.status(500).json({ error: error.message || 'Failed to fetch students', stack: error.stack });
    }
  }
}
