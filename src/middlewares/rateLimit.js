import { rateLimit } from 'express-rate-limit';

const QUINCE_MINUTOS = 15 * 60 * 1000;

// Límite general para toda la API
export const globalLimiter = rateLimit({
  windowMs: QUINCE_MINUTOS,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: ['Demasiadas solicitudes. Intenta de nuevo más tarde'] },
});

// Límite estricto para el login: solo cuentan los intentos fallidos
export const loginLimiter = rateLimit({
  windowMs: QUINCE_MINUTOS,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: [
      'Demasiados intentos fallidos de inicio de sesión. Intenta de nuevo en 15 minutos',
    ],
  },
});