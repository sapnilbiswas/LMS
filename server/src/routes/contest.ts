import { Router } from 'express';
import { ContestController } from '../controllers/contest';
import { ProctorController } from '../controllers/proctor';
import { LeaderboardService } from '../services/leaderboard';
import { requireAuth } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

const router = Router();

router.use(requireAuth);
router.use(withTenant);

router.get('/', ContestController.listContests);
router.get('/:id', ContestController.getContest);
router.post('/:id/register', ContestController.register);

router.get('/:id/leaderboard', async (req, res) => {
  try {
    const leaderboard = await LeaderboardService.getLeaderboard(req.params.id);
    res.json(leaderboard);
  } catch (err: any) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
});

router.post('/:id/proctor', ProctorController.logEvent);

export default router;
