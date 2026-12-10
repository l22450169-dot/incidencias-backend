import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  Nombre: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 100,
  },
  Correo: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    maxlength: 254,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'El correo no tiene un formato válido'],
  },
  Password: {
    type: String,
    required: true,
    minlength: 8,
    select: false,
  },
  Rol: {
    type: String,
    enum: ['Empleado', 'Técnico', 'Manager'],
    default: 'Empleado',
  },
  Activo: {
    type: Boolean,
    default: true,
  },
});

export default mongoose.model('User', userSchema);