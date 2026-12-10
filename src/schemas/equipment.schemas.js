import { z } from 'zod';
import { campoTexto } from './mensajes.js';

const idCategoria = z
  .string(campoTexto('La categoría', true))
  .regex(/^[a-f\d]{24}$/i, { error: 'La categoría no es válida' });

const nombre = z
  .string(campoTexto('El nombre'))
  .trim()
  .min(1, { error: 'El nombre es obligatorio' })
  .max(80, { error: 'El nombre no puede pasar de 80 caracteres' });

export const createEquipmentSchema = z.object({
  Id_Category: idCategoria,
  CodigoEquipo: z
    .string(campoTexto('El código'))
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3,4}-\d{2}$/, {
      error: 'El código debe tener el formato XXXX-NN (ej. TRIT-01)',
    }),
  Nombre: nombre,
});

export const updateEquipmentSchema = z
  .object({
    Id_Category: idCategoria.optional(),
    Nombre: nombre.optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    error: 'Envía al menos un campo para actualizar (Id_Category o Nombre)',
  });