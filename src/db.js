import mongoose from 'mongoose';
import { MONGO_URI } from './config.js';

export const connectDB = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('>>> Base de datos conectada');
  } catch (error) {
    console.log('Error al conectar con la base de datos:', error.message);
  }
};