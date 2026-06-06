import { Router } from 'express';
import multer from 'multer';
import { AuthController } from '../controllers/auth';
import { requireAuth } from '../middleware/auth';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/signup', AuthController.signup);
router.post('/login', AuthController.login);
router.post('/google', AuthController.googleLogin);
router.post('/refresh', AuthController.refresh);
router.get('/colleges', AuthController.listColleges);

// Requires auth
router.post('/logout', requireAuth, AuthController.logout);
router.get('/me', requireAuth, AuthController.me);
router.put('/me', requireAuth, AuthController.updateProfile);
router.post('/upload-avatar', requireAuth, upload.single('avatar'), AuthController.uploadAvatar);

export default router;
