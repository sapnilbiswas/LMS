import { Router } from 'express';
import { SubmissionController } from '../controllers/submission';
import { requireAuth } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';
import { submissionRateLimiter } from '../middleware/rateLimit';

const router = Router();

router.use(requireAuth);
router.use(withTenant);

router.post('/', submissionRateLimiter, SubmissionController.submit);
router.post('/run', submissionRateLimiter, SubmissionController.runCode);
router.get('/', SubmissionController.listMySubmissions);
router.get('/:id', SubmissionController.getSubmission);

export default router;
