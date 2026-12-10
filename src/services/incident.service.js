import Incident from '../models/incident.models.js';
import Equipment from '../models/equipment.models.js';
import User from '../models/user.models.js';
import MaintenanceLog from '../models/maintenanceLog.models.js';
import { AppError } from '../libs/errors.js';

const poblar = [
  {
    path: 'Id_Equipment',
    select: 'CodigoEquipo Nombre Id_Category',
    populate: { path: 'Id_Category', select: 'CodigoCategoria Nombre NivelRiesgo' },
  },
  { path: 'Id_Creador', select: 'Nombre' },
  { path: 'Id_Tecnico', select: 'Nombre' },
];

const camposEditables = ['Id_Equipment', 'Titulo', 'Descripcion', 'Prioridad'];

const verificarEquipo = async (idEquipo) => {
  const equipo = await Equipment.findById(idEquipo);
  if (!equipo) {
    throw new AppError(400, ['El equipo no existe']);
  }
  if (!equipo.Activo) {
    throw new AppError(409, ['El equipo está inactivo y no admite reportes']);
  }
};

const buscarReporte = async (id) => {
  const reporte = await Incident.findById(id);
  if (!reporte) {
    throw new AppError(404, ['Reporte no encontrado']);
  }
  return reporte;
};

// Agrega a cada reporte las horas totales de sus bitácoras y el último trabajo registrado
const adjuntarTrabajo = async (reportes) => {
  if (reportes.length === 0) return reportes;

  const resumen = await MaintenanceLog.aggregate([
    { $match: { Id_Incident: { $in: reportes.map((reporte) => reporte._id) } } },
    { $sort: { FechaDelTrabajo: 1 } },
    {
      $group: {
        _id: '$Id_Incident',
        horas: { $sum: '$HorasInvertidas' },
        ultimoTrabajo: { $last: '$AccionesRealizadas' },
      },
    },
  ]);

  const porReporte = new Map(resumen.map((dato) => [String(dato._id), dato]));

  for (const reporte of reportes) {
    const dato = porReporte.get(String(reporte._id));
    reporte.$locals.HorasTotales = Math.round((dato?.horas ?? 0) * 100) / 100;
    reporte.$locals.ResumenTrabajo = dato?.ultimoTrabajo ?? null;
  }

  return reportes;
};

// ---------- Parte 1: crear, mis reportes, editar y cancelar ----------

export const crearReporte = async (usuario, datos) => {
  await verificarEquipo(datos.Id_Equipment);

  const reporte = await Incident.create({
    Id_Equipment: datos.Id_Equipment,
    Id_Creador: usuario._id,
    Titulo: datos.Titulo,
    Descripcion: datos.Descripcion,
    Prioridad: datos.Prioridad,
  });

  return reporte.populate(poblar);
};

export const misReportes = async (usuario, { estado, prioridad }) => {
  const filtro = { Id_Creador: usuario._id };
  if (estado !== undefined) filtro.Estado = estado;
  if (prioridad !== undefined) filtro.Prioridad = prioridad;

  const reportes = await Incident.find(filtro)
    .sort({ FechaCreacion: -1 })
    .populate(poblar);
  return adjuntarTrabajo(reportes);
};

export const editarReporte = async (usuario, id, cambios) => {
  const reporte = await buscarReporte(id);

  if (!reporte.Id_Creador.equals(usuario._id)) {
    throw new AppError(403, ['Solo el creador puede editar este reporte']);
  }
  if (reporte.Estado !== 'Pendiente') {
    throw new AppError(409, ['Solo se pueden editar reportes en estado Pendiente']);
  }

  const cambiosValidos = {};
  for (const campo of camposEditables) {
    if (cambios[campo] !== undefined) cambiosValidos[campo] = cambios[campo];
  }

  if (
    cambiosValidos.Id_Equipment !== undefined &&
    !reporte.Id_Equipment.equals(cambiosValidos.Id_Equipment)
  ) {
    await verificarEquipo(cambiosValidos.Id_Equipment);
  }

  const actualizado = await Incident.findOneAndUpdate(
    { _id: id, Id_Creador: usuario._id, Estado: 'Pendiente' },
    { $set: cambiosValidos },
    { returnDocument: 'after', runValidators: true }
  );

  if (!actualizado) {
    throw new AppError(409, ['El reporte cambió de estado y ya no se puede editar']);
  }
  return actualizado.populate(poblar);
};

export const cancelarReporte = async (usuario, id) => {
  const reporte = await buscarReporte(id);

  const esCreador = reporte.Id_Creador.equals(usuario._id);
  if (!esCreador && usuario.Rol !== 'Manager') {
    throw new AppError(403, ['Solo el creador o el Manager pueden cancelar este reporte']);
  }
  if (reporte.Estado !== 'Pendiente') {
    throw new AppError(409, ['Solo se pueden cancelar reportes en estado Pendiente']);
  }

  const cancelado = await Incident.findOneAndUpdate(
    { _id: id, Estado: 'Pendiente' },
    { $set: { Estado: 'Cancelado' } },
    { returnDocument: 'after' }
  );

  if (!cancelado) {
    throw new AppError(409, ['El reporte cambió de estado y ya no se puede cancelar']);
  }
  return cancelado.populate(poblar);
};

// ---------- Parte 2: listados, asignar, completar y aprobar ----------

export const bandeja = async ({ estado }) => {
  const filtro = {};
  if (estado !== undefined) filtro.Estado = estado;

  const reportes = await Incident.find(filtro)
    .sort({ FechaCreacion: -1 })
    .populate(poblar);
  return adjuntarTrabajo(reportes);
};

export const reportesAsignados = async (usuario, { estado, tecnico }) => {
  const filtro = {};

  if (usuario.Rol === 'Técnico') {
    // El técnico solo ve lo que se le asignó a él
    filtro.Id_Tecnico = usuario._id;
  } else {
    // El Manager ve todo lo asignado, o lo de un técnico concreto
    filtro.Id_Tecnico = tecnico !== undefined ? tecnico : { $ne: null };
  }
  if (estado !== undefined) filtro.Estado = estado;

  const reportes = await Incident.find(filtro)
    .sort({ FechaCreacion: -1 })
    .populate(poblar);
  return adjuntarTrabajo(reportes);
};

export const asignarReporte = async (id, idTecnico) => {
  const reporte = await buscarReporte(id);
  if (reporte.Estado !== 'Pendiente') {
    throw new AppError(409, ['Solo se pueden asignar reportes en estado Pendiente']);
  }

  const tecnico = await User.findById(idTecnico);
  if (!tecnico) {
    throw new AppError(400, ['El técnico no existe']);
  }
  if (tecnico.Rol !== 'Técnico') {
    throw new AppError(409, ['El usuario seleccionado no es Técnico']);
  }
  if (!tecnico.Activo) {
    throw new AppError(409, ['El técnico está inactivo']);
  }

  const asignado = await Incident.findOneAndUpdate(
    { _id: id, Estado: 'Pendiente' },
    { $set: { Id_Tecnico: tecnico._id, Estado: 'En proceso' } },
    { returnDocument: 'after' }
  );

  if (!asignado) {
    throw new AppError(409, ['El reporte cambió de estado y ya no se puede asignar']);
  }
  return asignado.populate(poblar);
};

export const completarReporte = async (usuario, id, datos) => {
  const reporte = await buscarReporte(id);

  if (!reporte.Id_Tecnico || !reporte.Id_Tecnico.equals(usuario._id)) {
    throw new AppError(403, ['Solo el técnico asignado puede completar este reporte']);
  }
  if (reporte.Estado !== 'En proceso') {
    throw new AppError(409, ['Solo se pueden completar reportes en estado En proceso']);
  }

  // 1) Cambio de estado, condicionado para que no se complete dos veces
  const completado = await Incident.findOneAndUpdate(
    { _id: id, Estado: 'En proceso', Id_Tecnico: usuario._id },
    { $set: { Estado: 'Completado' } },
    { returnDocument: 'after' }
  );

  if (!completado) {
    throw new AppError(409, ['El reporte cambió de estado y ya no se puede completar']);
  }

  // 2) Bitácora del trabajo; si falla, se revierte el estado
  try {
    await MaintenanceLog.create({
      Id_Incident: completado._id,
      Id_Tecnico: usuario._id,
      AccionesRealizadas: datos.AccionesRealizadas,
      HorasInvertidas: datos.HorasInvertidas,
      FechaDelTrabajo: datos.FechaDelTrabajo,
    });
  } catch (error) {
    try {
      await Incident.updateOne(
        { _id: id, Estado: 'Completado' },
        { $set: { Estado: 'En proceso' } }
      );
    } catch (errorAlRevertir) {
      console.error('No se pudo revertir el estado del reporte', errorAlRevertir);
    }
    throw error;
  }

  return completado.populate(poblar);
};

export const aprobarReporte = async (id) => {
  const reporte = await buscarReporte(id);
  if (reporte.Estado !== 'Completado') {
    throw new AppError(409, ['Solo se pueden aprobar reportes en estado Completado']);
  }

  const aprobado = await Incident.findOneAndUpdate(
    { _id: id, Estado: 'Completado' },
    { $set: { Estado: 'Aprobado' } },
    { returnDocument: 'after' }
  );

  if (!aprobado) {
    throw new AppError(409, ['El reporte cambió de estado y ya no se puede aprobar']);
  }
  return aprobado.populate(poblar);
};

// ---------- Parte 3: histórico e intervenciones ----------

export const historial = async ({ desde, hasta, categoria, tecnico, equipo, prioridad }) => {
  const condiciones = [{ Estado: 'Aprobado' }];

  if (prioridad !== undefined) condiciones.push({ Prioridad: prioridad });
  if (tecnico !== undefined) condiciones.push({ Id_Tecnico: tecnico });
  if (equipo !== undefined) condiciones.push({ Id_Equipment: equipo });

  if (desde !== undefined) {
    condiciones.push({ FechaCreacion: { $gte: new Date(`${desde}T00:00:00.000Z`) } });
  }
  if (hasta !== undefined) {
    condiciones.push({ FechaCreacion: { $lte: new Date(`${hasta}T23:59:59.999Z`) } });
  }

  // El reporte no guarda su categoría: se obtiene por los equipos de esa categoría
  if (categoria !== undefined) {
    const idsEquipos = await Equipment.distinct('_id', { Id_Category: categoria });
    condiciones.push({ Id_Equipment: { $in: idsEquipos } });
  }

  const reportes = await Incident.find({ $and: condiciones })
    .sort({ FechaCreacion: -1 })
    .populate(poblar);

  await adjuntarTrabajo(reportes);

  const horas = reportes.reduce((suma, reporte) => suma + reporte.$locals.HorasTotales, 0);

  return {
    reportes,
    totales: {
      CantidadReportes: reportes.length,
      HorasInvertidas: Math.round(horas * 100) / 100,
    },
  };
};

export const intervenciones = async (usuario, id) => {
  const reporte = await buscarReporte(id);

  const esManager = usuario.Rol === 'Manager';
  const esCreador = reporte.Id_Creador.equals(usuario._id);
  const esTecnicoAsignado =
    reporte.Id_Tecnico !== null && reporte.Id_Tecnico.equals(usuario._id);

  if (!esManager && !esCreador && !esTecnicoAsignado) {
    throw new AppError(403, [
      'No tienes permiso para ver las intervenciones de este reporte',
    ]);
  }

  return MaintenanceLog.find({ Id_Incident: id })
    .sort({ FechaDelTrabajo: 1 })
    .populate('Id_Tecnico', 'Nombre');
};