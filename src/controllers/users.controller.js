import bcrypt from 'bcryptjs';
import User from '../models/user.models.js';
import Incident from '../models/incident.models.js';
import MaintenanceLog from '../models/maintenanceLog.models.js';

const ROLES = ['Empleado', 'Técnico', 'Manager'];

const esIdValido = (id) => /^[a-f\d]{24}$/i.test(id);

const datosUsuario = (user) => ({
  id: user._id,
  Nombre: user.Nombre,
  Correo: user.Correo,
  Rol: user.Rol,
  Activo: user.Activo,
});

const responderError = (error, res) => {
  if (error.code === 11000) {
    return res.status(409).json({ message: ['El correo ya está registrado'] });
  }
  if (error.name === 'ValidationError') {
    const mensajes = Object.values(error.errors).map((e) => e.message);
    return res.status(400).json({ message: mensajes });
  }
  console.error(error);
  return res.status(500).json({ message: ['Error interno del servidor'] });
};

export const getUsers = async (req, res) => {
  const { rol, activo } = req.query;
  const filtro = {};

  if (rol !== undefined) {
    if (typeof rol !== 'string' || !ROLES.includes(rol)) {
      return res.status(400).json({ message: ['El rol no es válido'] });
    }
    filtro.Rol = rol;
  }

  if (activo !== undefined) {
    if (activo !== 'true' && activo !== 'false') {
      return res
        .status(400)
        .json({ message: ['El filtro activo debe ser true o false'] });
    }
    filtro.Activo = activo === 'true';
  }

  try {
    const users = await User.find(filtro).sort({ Nombre: 1 });
    res.json(users.map(datosUsuario));
  } catch (error) {
    responderError(error, res);
  }
};

export const createUser = async (req, res) => {
  const { Nombre, Correo, Password, Rol } = req.body;

  try {
    const passwordHash = await bcrypt.hash(Password, 12);
    const newUser = new User({ Nombre, Correo, Password: passwordHash, Rol });
    const userSaved = await newUser.save();

    res.status(201).json(datosUsuario(userSaved));
  } catch (error) {
    responderError(error, res);
  }
};

export const updateUser = async (req, res) => {
  const { id } = req.params;
  const { Nombre, Correo, Rol } = req.body;

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }

  try {
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: ['Usuario no encontrado'] });
    }

    if (Rol !== undefined && Rol !== user.Rol) {
      if (req.user._id.equals(id)) {
        return res
          .status(409)
          .json({ message: ['No puedes cambiar tu propio rol'] });
      }
            if (user.Rol === 'Técnico') {
        const enProceso = await Incident.countDocuments({
          Id_Tecnico: user._id,
          Estado: 'En proceso',
        });
        if (enProceso > 0) {
          return res.status(409).json({
            message: ['No se puede cambiar el rol: el técnico tiene reportes En proceso'],
          });
        }
      }

      user.Rol = Rol;
    }

    if (Nombre !== undefined) user.Nombre = Nombre;
    if (Correo !== undefined) user.Correo = Correo;

    const userSaved = await user.save();
    res.json(datosUsuario(userSaved));
  } catch (error) {
    responderError(error, res);
  }
};

export const setUserPassword = async (req, res) => {
  const { id } = req.params;
  const { Password } = req.body;

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }

  try {
    const passwordHash = await bcrypt.hash(Password, 12);
    const user = await User.findByIdAndUpdate(id, { Password: passwordHash });

    if (!user) {
      return res.status(404).json({ message: ['Usuario no encontrado'] });
    }

    res.json({ message: 'Contraseña restablecida' });
  } catch (error) {
    responderError(error, res);
  }
};

export const setUserStatus = async (req, res) => {
  const { id } = req.params;
  const { Activo } = req.body ?? {};

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }
  if (typeof Activo !== 'boolean') {
    return res
      .status(400)
      .json({ message: ['El campo Activo debe ser true o false'] });
  }
  if (Activo === false && req.user._id.equals(id)) {
    return res
      .status(409)
      .json({ message: ['No puedes desactivarte a ti mismo'] });
  }

  try {
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: ['Usuario no encontrado'] });
    }

        if (Activo === false && user.Rol === 'Técnico') {
      const enProceso = await Incident.countDocuments({
        Id_Tecnico: user._id,
        Estado: 'En proceso',
      });
      if (enProceso > 0) {
        return res.status(409).json({
          message: ['No se puede desactivar: el técnico tiene reportes En proceso'],
        });
      }
    }

    user.Activo = Activo;
    const userSaved = await user.save();

    res.json(datosUsuario(userSaved));
  } catch (error) {
    responderError(error, res);
  }
};

export const deleteUser = async (req, res) => {
  const { id } = req.params;

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }
  if (req.user._id.equals(id)) {
    return res
      .status(409)
      .json({ message: ['No puedes eliminarte a ti mismo'] });
  }

  try {
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: ['Usuario no encontrado'] });
    }

        const [comoCreador, comoTecnico, bitacoras] = await Promise.all([
      Incident.countDocuments({ Id_Creador: user._id }),
      Incident.countDocuments({ Id_Tecnico: user._id }),
      MaintenanceLog.countDocuments({ Id_Tecnico: user._id }),
    ]);
    if (comoCreador + comoTecnico + bitacoras > 0) {
      return res.status(409).json({
        message: [
          'No se puede eliminar: el usuario tiene reportes o bitácoras asociados. Desactívalo en su lugar',
        ],
      });
    }
    
    await user.deleteOne();

    res.json({ message: 'Usuario eliminado', id: user._id });
  } catch (error) {
    responderError(error, res);
  }
};