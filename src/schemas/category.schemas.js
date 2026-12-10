import { z } from 'zod';
import { campoTexto } from './mensajes.js';

export const createCategorySchema = z.object({
  CodigoCategoria: z
    .string(campoTexto('El código'))
    .trim()
    .toUpperCase()
    .regex(/^CAT-[A-Z]{3,4}-\d{2}$/, {
      error: 'El código debe tener el formato CAT-XXXX-NN (ej. CAT-TRIT-01)',
    }),
  Nombre: z
    .string(campoTexto('El nombre'))
    .trim()
    .min(1, { error: 'El nombre es obligatorio' })
    .max(80, { error: 'El nombre no puede pasar de 80 caracteres' }),
  Descripcion: z
    .string(campoTexto('La descripción', true))
    .trim()
    .max(300, { error: 'La descripción no puede pasar de 300 caracteres' })
    .optional(),
  NivelRiesgo: z
    .enum(['Bajo', 'Medio', 'Alto', 'Crítico'], {
      error: 'El nivel de riesgo debe ser Bajo, Medio, Alto o Crítico',
    })
    .optional(),
});