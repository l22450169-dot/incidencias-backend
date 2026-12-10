import { Router } from 'express';
import { authRequired } from '../middlewares/validateToken.js';
import { requireRole } from '../middlewares/validateRole.js';
import { validateSchema } from '../middlewares/validateSchema.js';
import {
  createUserSchema,
  updateUserSchema,
  passwordSchema,
} from '../schemas/user.schemas.js';
import {
  getUsers,
  createUser,
  updateUser,
  setUserPassword,
  setUserStatus,
  deleteUser,
} from '../controllers/users.controller.js';

const router = Router();

// Todo este recurso es solo para el Manager
router.use(authRequired, requireRole('Manager'));

router.get('/', getUsers);
router.post('/', validateSchema(createUserSchema), createUser);
router.put('/:id', validateSchema(updateUserSchema), updateUser);
router.patch('/:id/password', validateSchema(passwordSchema), setUserPassword);
router.patch('/:id/status', setUserStatus);
router.delete('/:id', deleteUser);

export default router;