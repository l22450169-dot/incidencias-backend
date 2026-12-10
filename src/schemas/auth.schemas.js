import { z } from 'zod';
import { campoTexto } from './mensajes.js';

export const correo = z
  .string(campoTexto('El correo'))
  .trim()
  .toLowerCase()
  .max(254, { error: 'El correo no puede pasar de 254 caracteres' })
  .pipe(z.email({ error: 'El correo no es válido' }));

export const passwordNueva = z
  .string(campoTexto('La contraseña', true))
  .min(8, { error: 'La contraseña debe tener al menos 8 caracteres' })
  .refine((valor) => Buffer.byteLength(valor, 'utf8') <= 72, {
    error: 'La contraseña no puede pasar de 72 caracteres',
  });

export const loginSchema = z.object({
  Correo: correo,
  Password: z
    .string(campoTexto('La contraseña', true))
    .min(8, { error: 'La contraseña debe tener al menos 8 caracteres' }),
});