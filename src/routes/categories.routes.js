import { Router } from 'express';
import { authRequired } from '../middlewares/validateToken.js';
import { requireRole } from '../middlewares/validateRole.js';
import { validateSchema } from '../middlewares/validateSchema.js';
import { createCategorySchema } from '../schemas/category.schemas.js';
import {
  getCategories,
  createCategory,
  updateCategory,
  setCategoryStatus,
  deleteCategory,
} from '../controllers/categories.controller.js';

const router = Router();

router.get('/', authRequired, getCategories);
router.post(
  '/',
  authRequired,
  requireRole('Manager'),
  validateSchema(createCategorySchema),
  createCategory
);
router.put('/:id', authRequired, requireRole('Manager'), updateCategory);
router.patch('/:id/status', authRequired, requireRole('Manager'), setCategoryStatus);
router.delete('/:id', authRequired, requireRole('Manager'), deleteCategory);

export default router;