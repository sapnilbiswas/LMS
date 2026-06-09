import { Router } from 'express';
import { PlatformController } from '../controllers/platform';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

router.get('/profiles', PlatformController.getConnectedProfiles);

router.post('/leetcode/connect', PlatformController.connectLeetCode);
router.delete('/leetcode/disconnect', PlatformController.disconnectLeetCode);

router.post('/codeforces/connect', PlatformController.connectCodeforces);
router.delete('/codeforces/disconnect', PlatformController.disconnectCodeforces);

router.post('/codechef/connect', PlatformController.connectCodeChef);
router.delete('/codechef/disconnect', PlatformController.disconnectCodeChef);

router.get('/:platform/heatmap', PlatformController.getHeatmap);
router.get('/:platform/rating-history', PlatformController.getRatingHistory);
router.post('/:platform/verify', PlatformController.verifyPlatform);

export default router;
