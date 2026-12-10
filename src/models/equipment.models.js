import mongoose from 'mongoose';

const equipmentSchema = new mongoose.Schema({
  Id_Category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true,
  },
  CodigoEquipo: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true,
    maxlength: 20,
    immutable: true,
    match: [
      /^[A-Z]{3,4}-\d{2}$/,
      'El código debe tener el formato XXXX-NN (ej. TRIT-01)',
    ],
  },
  Nombre: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80,
  },
  Activo: {
    type: Boolean,
    default: true,
  },
});

export default mongoose.model('Equipment', equipmentSchema);