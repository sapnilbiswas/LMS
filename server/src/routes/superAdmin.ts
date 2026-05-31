import { Router } from 'express';
import { SuperAdminController } from '../controllers/superAdmin';
import { SuperAdminMetricsController } from '../controllers/superAdminMetrics';
import { requireAuth, requireRole } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

const router = Router();

// All super admin routes require SUPER_ADMIN role
router.use(requireAuth);
router.use(requireRole(['SUPER_ADMIN']));
router.use(withTenant); // Injects unscoped prisma for SUPER_ADMIN

router.post('/colleges', SuperAdminController.createCollege);
router.get('/colleges', SuperAdminController.listColleges);
router.patch('/colleges/:id', SuperAdminController.updateCollege);
router.post('/colleges/:id/admins', SuperAdminController.provisionAdmin);
router.get('/analytics', SuperAdminController.getAnalytics);
router.post('/problems', SuperAdminController.createGlobalProblem);
router.get('/problems', SuperAdminController.listProblems);
router.delete('/problems/:id', SuperAdminController.deleteProblem);

router.get('/contests', SuperAdminController.listContests);
router.delete('/contests/:id', SuperAdminController.deleteContest);

router.get('/metrics', SuperAdminMetricsController.getSystemMetrics);
router.get('/metrics/queue', SuperAdminMetricsController.getQueueMetrics);
router.get('/students', SuperAdminController.listStudents);
router.get('/students/:id', SuperAdminController.getStudentDetail);

router.get('/admins', SuperAdminController.listAdmins);
router.post('/admins', SuperAdminController.createAdmin);
router.delete('/admins/:id', SuperAdminController.deleteAdmin);

export default router;

