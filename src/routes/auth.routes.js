import { Router } from 'express';
import { login, logout, profile } from '../controllers/auth.controller.js';
import { authRequired } from '../middlewares/validateToken.js';
import { validateSchema } from '../middlewares/validateSchema.js';
import { loginLimiter } from '../middlewares/rateLimit.js';
import { loginSchema } from '../schemas/auth.schemas.js';

const router = Router();

router.post('/login', loginLimiter, validateSchema(loginSchema), login);
router.post('/logout', logout);
router.get('/me', authRequired, profile);

export default router;
