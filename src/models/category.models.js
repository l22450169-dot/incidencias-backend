import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  CodigoCategoria: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true,
    maxlength: 20,
    match: [
      /^CAT-[A-Z]{3,4}-\d{2}$/,
      'El código debe tener el formato CAT-XXXX-NN (ej. CAT-TRIT-01)',
    ],
  },
  Nombre: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80,
  },
  Descripcion: {
    type: String,
    trim: true,
    maxlength: 300,
  },
  NivelRiesgo: {
    type: String,
    enum: ['Bajo', 'Medio', 'Alto', 'Crítico'],
    default: 'Bajo',
  },
  Activo: {
    type: Boolean,
    default: true,
  },
});

export default mongoose.model('Category', categorySchema);