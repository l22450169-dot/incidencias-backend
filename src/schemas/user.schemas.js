import { z } from 'zod';
import { campoTexto } from './mensajes.js';
import { correo, passwordNueva } from './auth.schemas.js';

const nombre = z
  .string(campoTexto('El nombre'))
  .trim()
  .min(3, { error: 'El nombre debe tener al menos 3 caracteres' })
  .max(100, { error: 'El nombre no puede pasar de 100 caracteres' });

const rol = z.enum(['Empleado', 'Técnico', 'Manager'], {
  error: 'El rol debe ser Empleado, Técnico o Manager',
});

export const createUserSchema = z.object({
  Nombre: nombre,
  Correo: correo,
  Password: passwordNueva,
  Rol: rol.optional(),
});

export const updateUserSchema = z
  .object({
    Nombre: nombre.optional(),
    Correo: correo.optional(),
    Rol: rol.optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    error: 'Envía al menos un campo para actualizar (Nombre, Correo o Rol)',
  });

export const passwordSchema = z.object({
  Password: passwordNueva,
});