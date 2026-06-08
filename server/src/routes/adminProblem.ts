import { Router } from 'express';
import { AdminProblemController } from '../controllers/adminProblem';
import { requireAuth, requireRole } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

const router = Router();

// Requires ADMIN or SUPER_ADMIN role
router.use(requireAuth);
router.use(requireRole(['ADMIN', 'SUPER_ADMIN']));
router.use(withTenant); 

router.post('/', AdminProblemController.createProblem);
router.get('/', AdminProblemController.listProblems);
router.post('/generate-testcases', AdminProblemController.generateTestcases);
router.get('/:id', AdminProblemController.getProblem);
router.patch('/:id', AdminProblemController.updateProblem);
router.post('/:id/testcases', AdminProblemController.uploadTestcases);
router.post('/:id/validate', AdminProblemController.validateProblem);
router.post('/:id/publish', AdminProblemController.publishProblem);
router.post('/:id/unpublish', AdminProblemController.unpublishProblem);
router.post('/:id/archive', AdminProblemController.archiveProblem);
router.delete('/:id', AdminProblemController.deleteProblem);

export default router;
