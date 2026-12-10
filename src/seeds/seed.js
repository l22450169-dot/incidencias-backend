import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../db.js';
import User from '../models/user.models.js';
import Category from '../models/category.models.js';
import Equipment from '../models/equipment.models.js';

const usuarios = [
  {
    Nombre: 'Manager SP',
    Correo: 'manager@lab.com',
    Password: 'Manager12345',
    Rol: 'Manager',
  },
  {
    Nombre: 'Técnico SP',
    Correo: 'tecnico@lab.com',
    Password: 'Tecnico12345',
    Rol: 'Técnico',
  },
  {
    Nombre: 'Empleado SP',
    Correo: 'empleado@lab.com',
    Password: 'Empleado12345',
    Rol: 'Empleado',
  },
];

const categorias = [
  {
    CodigoCategoria: 'CAT-TRIT-01',
    Nombre: 'Trituradoras',
    Descripcion: 'Equipos de trituración primaria y secundaria',
    NivelRiesgo: 'Alto',
  },
  {
    CodigoCategoria: 'CAT-PULV-01',
    Nombre: 'Pulverizadores',
    Descripcion: 'Equipos de pulverización de muestras',
    NivelRiesgo: 'Medio',
  },
  {
    CodigoCategoria: 'CAT-DIV-01',
    Nombre: 'Divisores de muestra',
    Descripcion: 'Equipos para dividir y reducir muestras',
    NivelRiesgo: 'Bajo',
  },
];

const equipos = [
  { CodigoEquipo: 'TRIT-01', Nombre: 'Trituradora 1', Categoria: 'CAT-TRIT-01' },
  { CodigoEquipo: 'TRIT-02', Nombre: 'Trituradora 2', Categoria: 'CAT-TRIT-01' },
  { CodigoEquipo: 'PULV-01', Nombre: 'Pulverizador 1', Categoria: 'CAT-PULV-01' },
  { CodigoEquipo: 'PULV-02', Nombre: 'Pulverizador 2', Categoria: 'CAT-PULV-01' },
  { CodigoEquipo: 'PULV-03', Nombre: 'Pulverizador 3', Categoria: 'CAT-PULV-01' },
  { CodigoEquipo: 'DIV-01', Nombre: 'Divisor de muestra 1', Categoria: 'CAT-DIV-01' },
  { CodigoEquipo: 'DIV-02', Nombre: 'Divisor de muestra 2', Categoria: 'CAT-DIV-01' },
  { CodigoEquipo: 'DIV-03', Nombre: 'Divisor de muestra 3', Categoria: 'CAT-DIV-01' },
];

const sembrar = async () => {
  await connectDB();

  if (mongoose.connection.readyState !== 1) {
    console.error('No se pudo conectar a la base de datos. ¿Está encendido MongoDB?');
    process.exit(1);
  }

  try {
    console.log('--- Usuarios ---');
    for (const datos of usuarios) {
      const existe = await User.findOne({ Correo: datos.Correo });
      if (existe) {
        console.log(`Ya existía: ${datos.Correo}`);
        continue;
      }
      const passwordHash = await bcrypt.hash(datos.Password, 12);
      await User.create({ ...datos, Password: passwordHash });
      console.log(`Creado: ${datos.Correo} (${datos.Rol})`);
    }

    console.log('--- Categorías ---');
    for (const datos of categorias) {
      const existe = await Category.findOne({ CodigoCategoria: datos.CodigoCategoria });
      if (existe) {
        console.log(`Ya existía: ${datos.CodigoCategoria}`);
        continue;
      }
      await Category.create(datos);
      console.log(`Creada: ${datos.CodigoCategoria}`);
    }

    console.log('--- Equipos ---');
    for (const { Categoria, ...datos } of equipos) {
      const existe = await Equipment.findOne({ CodigoEquipo: datos.CodigoEquipo });
      if (existe) {
        console.log(`Ya existía: ${datos.CodigoEquipo}`);
        continue;
      }

      const categoria = await Category.findOne({ CodigoCategoria: Categoria });
      if (!categoria || !categoria.Activo) {
        console.log(`Omitido: ${datos.CodigoEquipo} (la categoría ${Categoria} no existe o está inactiva)`);
        continue;
      }

      await Equipment.create({ ...datos, Id_Category: categoria._id });
      console.log(`Creado: ${datos.CodigoEquipo}`);
    }

    console.log('Seed terminado.');
  } catch (error) {
    console.error('Error al ejecutar el seed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

sembrar();