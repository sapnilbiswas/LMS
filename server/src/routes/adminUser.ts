import { Router } from 'express';
import { AdminUserController } from '../controllers/adminUser';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

// Apply auth and admin role check
router.use(requireAuth, requireRole(['ADMIN']));

router.get('/pending', AdminUserController.getPendingUsers);
router.get('/students', AdminUserController.getStudents);
router.post('/:userId/approve', AdminUserController.approveUser);
router.post('/:userId/reject', AdminUserController.rejectUser);

export default router;
