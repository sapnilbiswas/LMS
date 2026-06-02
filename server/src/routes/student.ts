import { Router } from 'express';
import { StudentController } from '../controllers/student';
import { requireAuth } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

const router = Router();

router.use(requireAuth);
router.use(withTenant);

router.get('/dashboard', StudentController.getDashboardStats);

export default router;
