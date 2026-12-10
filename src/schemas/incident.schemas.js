import { z } from 'zod';
import { campoTexto } from './mensajes.js';

const idEquipo = z
  .string(campoTexto('El equipo'))
  .regex(/^[a-f\d]{24}$/i, { error: 'El equipo no es válido' });

const titulo = z
  .string(campoTexto('El título'))
  .trim()
  .min(5, { error: 'El título debe tener al menos 5 caracteres' })
  .max(120, { error: 'El título no puede pasar de 120 caracteres' });

const descripcion = z
  .string(campoTexto('La descripción', true))
  .trim()
  .min(1, { error: 'La descripción es obligatoria' })
  .max(1000, { error: 'La descripción no puede pasar de 1000 caracteres' });

const prioridad = z.enum(['Baja', 'Media', 'Alta', 'Crítica'], {
  error: 'La prioridad debe ser Baja, Media, Alta o Crítica',
});

export const createIncidentSchema = z.object({
  Id_Equipment: idEquipo,
  Titulo: titulo,
  Descripcion: descripcion,
  Prioridad: prioridad.optional(),
});

export const updateIncidentSchema = z
  .object({
    Id_Equipment: idEquipo.optional(),
    Titulo: titulo.optional(),
    Descripcion: descripcion.optional(),
    Prioridad: prioridad.optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, {
    error:
      'Envía al menos un campo para actualizar (Id_Equipment, Titulo, Descripcion o Prioridad)',
  });

export const assignIncidentSchema = z.object({
  Id_Tecnico: z
    .string(campoTexto('El técnico'))
    .regex(/^[a-f\d]{24}$/i, { error: 'El técnico no es válido' }),
});

export const completeIncidentSchema = z.object({
  AccionesRealizadas: z
    .string(campoTexto('Las acciones realizadas', true))
    .trim()
    .min(10, { error: 'Las acciones realizadas deben tener al menos 10 caracteres' })
    .max(2000, { error: 'Las acciones realizadas no pueden pasar de 2000 caracteres' }),
  HorasInvertidas: z
    .number({
      error: (issue) =>
        issue.input === undefined
          ? 'Las horas invertidas son obligatorias'
          : 'Las horas invertidas deben ser un número',
    })
    .min(0.25, { error: 'Las horas invertidas deben ser al menos 0.25' })
    .max(999, { error: 'Las horas invertidas no pueden pasar de 999' }),
  FechaDelTrabajo: z
    .string(campoTexto('La fecha del trabajo', true))
    .pipe(z.coerce.date({ error: 'La fecha del trabajo no es válida' }))
    .optional(),
});

const esFechaValida = (valor) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00.000Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
};

const fechaFiltro = (etiqueta) =>
  z
    .string(campoTexto(etiqueta, true))
    .refine(esFechaValida, {
      error: `${etiqueta} no es válida (usa el formato AAAA-MM-DD)`,
    });

const idFiltro = (mensaje) =>
  z.string({ error: mensaje }).regex(/^[a-f\d]{24}$/i, { error: mensaje });

export const historyQuerySchema = z
  .object({
    desde: fechaFiltro('La fecha inicial').optional(),
    hasta: fechaFiltro('La fecha final').optional(),
    categoria: idFiltro('La categoría no es válida').optional(),
    tecnico: idFiltro('El técnico no es válido').optional(),
    equipo: idFiltro('El equipo no es válido').optional(),
    prioridad: z
      .enum(['Baja', 'Media', 'Alta', 'Crítica'], {
        error: 'La prioridad no es válida',
      })
      .optional(),
  })
  .refine((q) => !q.desde || !q.hasta || q.desde <= q.hasta, {
    error: 'La fecha inicial no puede ser posterior a la final',
  });