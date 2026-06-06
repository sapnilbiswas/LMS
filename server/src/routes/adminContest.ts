import { Router } from 'express';
import { AdminContestController } from '../controllers/adminContest';
import { ProctorController } from '../controllers/proctor';
import { requireAuth, requireRole } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

const router = Router();

router.use(requireAuth);
router.use(requireRole(['ADMIN', 'SUPER_ADMIN']));
router.use(withTenant);

router.get('/', AdminContestController.listContests);
router.get('/:id', AdminContestController.getContest);
router.post('/', AdminContestController.createContest);
router.patch('/:id', AdminContestController.updateContest);
router.delete('/:id', AdminContestController.deleteContest);
router.get('/:id/problems', AdminContestController.listContestProblems);
router.post('/:id/problems', AdminContestController.attachProblem);
router.delete('/:id/problems/:problemId', AdminContestController.detachProblem);

router.get('/:id/leaderboard/csv', AdminContestController.downloadLeaderboardCsv);
router.get('/:id/leaderboard', AdminContestController.getLeaderboard);
router.get('/:id/submissions', AdminContestController.listSubmissions);
router.get('/submissions/:submissionId/code', AdminContestController.getSubmissionCode);

router.get('/:id/proctor', ProctorController.listContestEvents);
router.get('/:id/participants', AdminContestController.listParticipants);
router.post('/:id/rejoin/:userId', AdminContestController.revokeTermination);
router.post('/:id/unsubmit/:userId', AdminContestController.revokeSubmission);
router.post('/:id/extra-time/:userId', AdminContestController.allocateExtraTime);

export default router;

