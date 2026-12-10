import mongoose from 'mongoose';

const incidentSchema = new mongoose.Schema({
  Id_Equipment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Equipment',
    required: true,
  },
  Id_Creador: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    immutable: true,
  },
  Id_Tecnico: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  Titulo: {
    type: String,
    required: true,
    trim: true,
    minlength: 5,
    maxlength: 120,
  },
  Descripcion: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000,
  },
  Prioridad: {
    type: String,
    enum: ['Baja', 'Media', 'Alta', 'Crítica'],
    default: 'Media',
  },
  Estado: {
    type: String,
    enum: ['Pendiente', 'En proceso', 'Completado', 'Aprobado', 'Cancelado'],
    default: 'Pendiente',
  },
  FechaCreacion: {
    type: Date,
    required: true,
    default: Date.now,
  },
});

export default mongoose.model('Incident', incidentSchema);