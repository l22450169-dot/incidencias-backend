import { Router } from 'express';
import { authRequired } from '../middlewares/validateToken.js';
import { requireRole } from '../middlewares/validateRole.js';
import { validateSchema } from '../middlewares/validateSchema.js';
import {
  createEquipmentSchema,
  updateEquipmentSchema,
} from '../schemas/equipment.schemas.js';
import {
  getEquipment,
  getEquipmentByCode,
  createEquipment,
  updateEquipment,
  setEquipmentStatus,
  deleteEquipment,
} from '../controllers/equipment.controller.js';

const router = Router();

router.get('/', authRequired, getEquipment);
router.get('/:codigo', authRequired, getEquipmentByCode);
router.post(
  '/',
  authRequired,
  requireRole('Manager'),
  validateSchema(createEquipmentSchema),
  createEquipment
);
router.put(
  '/:id',
  authRequired,
  requireRole('Manager'),
  validateSchema(updateEquipmentSchema),
  updateEquipment
);
router.patch('/:id/status', authRequired, requireRole('Manager'), setEquipmentStatus);
router.delete('/:id', authRequired, requireRole('Manager'), deleteEquipment);

export default router;