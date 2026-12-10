import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { CLIENT_URL, IS_PRODUCTION } from './config.js';
import { globalLimiter } from './middlewares/rateLimit.js';
import { errorHandler } from './middlewares/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import categoriesRoutes from './routes/categories.routes.js';
import equipmentRoutes from './routes/equipment.routes.js';
import incidentsRoutes from './routes/incidents.routes.js';

const app = express();

// Detrás del hosting hay un proxy: sin esto, todos los usuarios
// parecerían tener la misma IP y compartirían el límite de peticiones
if (IS_PRODUCTION) {
  app.set('trust proxy', 1);
}

app.use(helmet());
app.get('/', (req, res) => {
  res.json({ message: 'API del Sistema de Incidencias SP' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(morgan('dev'));
app.use(globalLimiter);

// La API nunca debe guardarse en la caché del navegador
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/incidents', incidentsRoutes);

// Rutas inexistentes
app.use((req, res) => {
  res.status(404).json({ message: ['Ruta no encontrada'] });
});

// Siempre lo último
app.use(errorHandler);

export default app;