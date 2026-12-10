import * as incidentService from '../services/incident.service.js';
import { AppError } from '../libs/errors.js';
import { historyQuerySchema } from '../schemas/incident.schemas.js';

const ESTADOS = ['Pendiente', 'En proceso', 'Completado', 'Aprobado', 'Cancelado'];
const PRIORIDADES = ['Baja', 'Media', 'Alta', 'Crítica'];

const esIdValido = (id) => /^[a-f\d]{24}$/i.test(id);

const filtroInvalido = (valor, permitidos) =>
  valor !== undefined && (typeof valor !== 'string' || !permitidos.includes(valor));

const datosReporte = (reporte) => {
  const equipo = reporte.Id_Equipment;
  const categoria = equipo?.Id_Category;
  const creador = reporte.Id_Creador;
  const tecnico = reporte.Id_Tecnico;

  return {
    id: reporte._id,
    Titulo: reporte.Titulo,
    Descripcion: reporte.Descripcion,
    Prioridad: reporte.Prioridad,
    Estado: reporte.Estado,
    FechaCreacion: reporte.FechaCreacion,
    Equipo: equipo
      ? { id: equipo._id, CodigoEquipo: equipo.CodigoEquipo, Nombre: equipo.Nombre }
      : null,
    Categoria: categoria
      ? {
          id: categoria._id,
          CodigoCategoria: categoria.CodigoCategoria,
          Nombre: categoria.Nombre,
          NivelRiesgo: categoria.NivelRiesgo,
        }
      : null,
    Creador: creador ? { id: creador._id, Nombre: creador.Nombre } : null,
    Tecnico: tecnico ? { id: tecnico._id, Nombre: tecnico.Nombre } : null,
        ...(reporte.$locals?.HorasTotales !== undefined && {
      HorasTotales: reporte.$locals.HorasTotales,
      ResumenTrabajo: reporte.$locals.ResumenTrabajo,
    }),
  };
};

const responderError = (error, res) => {
  if (error instanceof AppError) {
    return res.status(error.status).json({ message: error.mensajes });
  }
  if (error.name === 'ValidationError') {
    const mensajes = Object.values(error.errors).map((e) => e.message);
    return res.status(400).json({ message: mensajes });
  }
  console.error(error);
  return res.status(500).json({ message: ['Error interno del servidor'] });
};

// ---------- Parte 1 ----------

export const createIncident = async (req, res) => {
  try {
    const reporte = await incidentService.crearReporte(req.user, req.body);
    res.status(201).json(datosReporte(reporte));
  } catch (error) {
    responderError(error, res);
  }
};

export const getMyIncidents = async (req, res) => {
  const { estado, prioridad } = req.query;

  if (filtroInvalido(estado, ESTADOS)) {
    return res.status(400).json({ message: ['El estado no es válido'] });
  }
  if (filtroInvalido(prioridad, PRIORIDADES)) {
    return res.status(400).json({ message: ['La prioridad no es válida'] });
  }

  try {
    const lista = await incidentService.misReportes(req.user, { estado, prioridad });
    res.json(lista.map(datosReporte));
  } catch (error) {
    responderError(error, res);
  }
};

export const updateIncident = async (req, res) => {
  const { id } = req.params;

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }

  try {
    const reporte = await incidentService.editarReporte(req.user, id, req.body);
    res.json(datosReporte(reporte));
  } catch (error) {
    responderError(error, res);
  }
};

export const cancelIncident = async (req, res) => {
  const { id } = req.params;

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }

  try {
    const reporte = await incidentService.cancelarReporte(req.user, id);
    res.json(datosReporte(reporte));
  } catch (error) {
    responderError(error, res);
  }
};

// ---------- Parte 2 ----------

export const getIncidentsInbox = async (req, res) => {
  const { estado } = req.query;

  if (filtroInvalido(estado, ESTADOS)) {
    return res.status(400).json({ message: ['El estado no es válido'] });
  }

  try {
    const lista = await incidentService.bandeja({ estado });
    res.json(lista.map(datosReporte));
  } catch (error) {
    responderError(error, res);
  }
};

export const getAssignedIncidents = async (req, res) => {
  const { estado, tecnico } = req.query;

  if (filtroInvalido(estado, ESTADOS)) {
    return res.status(400).json({ message: ['El estado no es válido'] });
  }
  if (tecnico !== undefined && (typeof tecnico !== 'string' || !esIdValido(tecnico))) {
    return res.status(400).json({ message: ['El técnico no es válido'] });
  }

  try {
    const lista = await incidentService.reportesAsignados(req.user, { estado, tecnico });
    res.json(lista.map(datosReporte));
  } catch (error) {
    responderError(error, res);
  }
};

export const assignIncident = async (req, res) => {
  const { id } = req.params;

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }

  try {
    const reporte = await incidentService.asignarReporte(id, req.body.Id_Tecnico);
    res.json(datosReporte(reporte));
  } catch (error) {
    responderError(error, res);
  }
};

export const completeIncident = async (req, res) => {
  const { id } = req.params;

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }

  try {
    const reporte = await incidentService.completarReporte(req.user, id, req.body);
    res.json(datosReporte(reporte));
  } catch (error) {
    responderError(error, res);
  }
};

export const approveIncident = async (req, res) => {
  const { id } = req.params;

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }

  try {
    const reporte = await incidentService.aprobarReporte(id);
    res.json(datosReporte(reporte));
  } catch (error) {
    responderError(error, res);
  }
};

// ---------- Parte 3 ----------

const datosBitacora = (bitacora) => ({
  id: bitacora._id,
  AccionesRealizadas: bitacora.AccionesRealizadas,
  HorasInvertidas: bitacora.HorasInvertidas,
  FechaDelTrabajo: bitacora.FechaDelTrabajo,
  Tecnico: bitacora.Id_Tecnico
    ? { id: bitacora.Id_Tecnico._id, Nombre: bitacora.Id_Tecnico.Nombre }
    : null,
});

export const getIncidentsHistory = async (req, res) => {
  const resultado = historyQuerySchema.safeParse(req.query);

  if (!resultado.success) {
    return res
      .status(400)
      .json({ message: resultado.error.issues.map((issue) => issue.message) });
  }

  try {
    const { reportes, totales } = await incidentService.historial(resultado.data);
    res.json({ Totales: totales, Reportes: reportes.map(datosReporte) });
  } catch (error) {
    responderError(error, res);
  }
};

export const getIncidentLogs = async (req, res) => {
  const { id } = req.params;

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }

  try {
    const bitacoras = await incidentService.intervenciones(req.user, id);
    res.json(bitacoras.map(datosBitacora));
  } catch (error) {
    responderError(error, res);
  }
};