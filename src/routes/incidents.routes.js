import { Router } from 'express';
import { authRequired } from '../middlewares/validateToken.js';
import { requireRole } from '../middlewares/validateRole.js';
import { validateSchema } from '../middlewares/validateSchema.js';
import {
  createIncidentSchema,
  updateIncidentSchema,
  assignIncidentSchema,
  completeIncidentSchema,
} from '../schemas/incident.schemas.js';
import {
  createIncident,
  getMyIncidents,
  updateIncident,
  cancelIncident,
  getIncidentsInbox,
  getAssignedIncidents,
  assignIncident,
  completeIncident,
  approveIncident,
  getIncidentsHistory,
  getIncidentLogs,
} from '../controllers/incidents.controller.js';

const router = Router();

// Todas las rutas exigen sesión
router.use(authRequired);

// Cualquier usuario con sesión
router.post('/', validateSchema(createIncidentSchema), createIncident);
router.get('/mine', getMyIncidents);
router.put('/:id', validateSchema(updateIncidentSchema), updateIncident);
router.patch('/:id/cancel', cancelIncident);

// El servicio decide si el usuario puede ver las intervenciones de ese reporte
router.get('/:id/logs', getIncidentLogs);

// Técnico y Manager
router.get('/assigned', requireRole('Técnico', 'Manager'), getAssignedIncidents);

// Solo Manager
router.get('/history', requireRole('Manager'), getIncidentsHistory);
router.get('/', requireRole('Manager'), getIncidentsInbox);
router.patch(
  '/:id/assign',
  requireRole('Manager'),
  validateSchema(assignIncidentSchema),
  assignIncident
);
router.patch('/:id/approve', requireRole('Manager'), approveIncident);

// Solo Técnico (además, el servicio exige que sea el asignado)
router.patch(
  '/:id/complete',
  requireRole('Técnico'),
  validateSchema(completeIncidentSchema),
  completeIncident
);

export default router;