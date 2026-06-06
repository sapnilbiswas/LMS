import { Router } from 'express';
import { LeetLeagueController } from '../controllers/leetleague';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/stats', LeetLeagueController.getDashboardStats);

export default router;
