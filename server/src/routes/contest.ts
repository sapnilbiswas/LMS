import { Router } from 'express';
import { ContestController } from '../controllers/contest';
import { ProctorController } from '../controllers/proctor';
import { LeaderboardService } from '../services/leaderboard';
import { requireAuth } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

import { prisma } from '../config/prisma';

const router = Router();

// Public route: fetch live/upcoming public contests for the landing page (no auth needed)
router.get('/public/contests', async (req, res) => {
  try {
    const contests = await prisma.contest.findMany({
      where: {
        endTime: {
          gt: new Date()
        }
      },
      include: {
        college: {
          select: {
            name: true
          }
        },
        contestProblems: {
          select: {
            points: true,
            problem: {
              select: {
                difficulty: true
              }
            }
          }
        },
        registrations: {
          select: {
            userId: true
          }
        }
      }
    });

    const now = new Date();
    const sorted = contests.map(c => {
      const start = new Date(c.startTime);
      const end = new Date(c.endTime);
      const isLive = now >= start && now <= end;
      
      // Determine dominant difficulty
      const diffs = c.contestProblems.map(cp => cp.problem.difficulty);
      let difficulty = 'EASY';
      if (diffs.includes('HARD')) difficulty = 'HARD';
      else if (diffs.includes('MEDIUM')) difficulty = 'MEDIUM';

      return {
        id: c.id,
        title: c.title,
        startTime: c.startTime,
        endTime: c.endTime,
        collegeName: c.college.name,
        attendeesCount: c.registrations.length,
        difficulty,
        isLive,
        timeDifference: isLive 
          ? end.getTime() - now.getTime()
          : start.getTime() - now.getTime()
      };
    }).sort((a, b) => {
      if (a.isLive && !b.isLive) return -1;
      if (!a.isLive && b.isLive) return 1;
      return a.timeDifference - b.timeDifference;
    });

    res.json(sorted.slice(0, 3)); // Return top 3 for landing page
  } catch (err: any) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
});

router.use(requireAuth);
router.use(withTenant);

router.get('/', ContestController.listContests);
router.get('/external', ContestController.listExternalContests);
router.get('/:id', ContestController.getContest);
router.post('/:id/register', ContestController.register);

router.get('/:id/metadata', async (req, res) => {
  try {
    const contest = await prisma.contest.findUnique({
      where: { id: req.params.id },
      select: { title: true, scoringMode: true }
    });
    res.json(contest || {});
  } catch (err: any) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
});

router.get('/:id/leaderboard', async (req, res) => {
  try {
    const leaderboard = await LeaderboardService.getLeaderboard(req.params.id);
    res.json(leaderboard);
  } catch (err: any) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
});

router.post('/:id/submit', ContestController.submitContest);
router.post('/:id/proctor', ProctorController.logEvent);
router.post('/:id/heartbeat', ProctorController.heartbeat);

export default router;
