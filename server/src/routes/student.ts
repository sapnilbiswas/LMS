import { Router } from 'express';
import { StudentController } from '../controllers/student';
import { requireAuth } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

const router = Router();

router.use(requireAuth);
router.use(withTenant);

router.get('/dashboard', StudentController.getDashboardStats);
router.get('/scrape', StudentController.scrapeUrl);
router.get('/scrape-code360', StudentController.scrapeCode360);
router.get('/scrape-leetcode', StudentController.scrapeLeetcode);

router.get('/custom-sheets', StudentController.getCustomSheets);
router.post('/custom-sheets', StudentController.createCustomSheet);
router.put('/custom-sheets/:id', StudentController.updateCustomSheet);
router.delete('/custom-sheets/:id', StudentController.deleteCustomSheet);

export default router;
