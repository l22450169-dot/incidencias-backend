import mongoose from 'mongoose';

const maintenanceLogSchema = new mongoose.Schema({
  Id_Incident: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Incident',
    required: true,
  },
  Id_Tecnico: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  AccionesRealizadas: {
    type: String,
    required: true,
    trim: true,
    minlength: 10,
    maxlength: 2000,
  },
  HorasInvertidas: {
    type: Number,
    required: true,
    min: 0.25,
    max: 999,
  },
  FechaDelTrabajo: {
    type: Date,
    required: true,
    default: Date.now,
  },
});

export default mongoose.model('MaintenanceLog', maintenanceLogSchema);