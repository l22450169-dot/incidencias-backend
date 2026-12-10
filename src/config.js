import 'dotenv/config';

const requeridas = ['MONGO_URI', 'TOKEN_SECRET', 'CLIENT_URL'];
const faltantes = requeridas.filter((nombre) => !process.env[nombre]);

if (faltantes.length > 0) {
  console.error(`Faltan variables de entorno: ${faltantes.join(', ')}`);
  process.exit(1);
}

if (process.env.TOKEN_SECRET.length < 32) {
  console.error('TOKEN_SECRET debe tener al menos 32 caracteres.');
  process.exit(1);
}

export const NODE_ENV = process.env.NODE_ENV || 'development';
export const IS_PRODUCTION = NODE_ENV === 'production';
export const PORT = Number(process.env.PORT) || 4000;
export const MONGO_URI = process.env.MONGO_URI;
export const TOKEN_SECRET = process.env.TOKEN_SECRET;
export const CLIENT_URL = process.env.CLIENT_URL;

// En desarrollo (http) la cookie va con SameSite Lax.
// En producción el frontend y el backend suelen estar en dominios distintos:
// SameSite None lo permite, pero exige HTTPS (Secure).
export const COOKIE_OPTIONS = IS_PRODUCTION
  ? { httpOnly: true, sameSite: 'none', secure: true }
  : { httpOnly: true, sameSite: 'lax' };