import bcrypt from 'bcryptjs';
import User from '../models/user.models.js';
import { createAccessToken } from '../libs/jwt.js';
import { COOKIE_OPTIONS } from '../config.js';

const cookieOptions = COOKIE_OPTIONS;

const datosUsuario = (user) => ({
  id: user._id,
  Nombre: user.Nombre,
  Correo: user.Correo,
  Rol: user.Rol,
  Activo: user.Activo,
});

export const login = async (req, res) => {
  const { Correo, Password } = req.body ?? {};

  if (typeof Correo !== 'string' || typeof Password !== 'string') {
    return res
      .status(400)
      .json({ message: ['Correo y contraseña son obligatorios'] });
  }

  try {
    const userFound = await User.findOne({
      Correo: Correo.trim().toLowerCase(),
    }).select('+Password');

    if (!userFound || !userFound.Activo) {
      return res.status(401).json({ message: ['Credenciales inválidas'] });
    }

    const isMatch = await bcrypt.compare(Password, userFound.Password);
    if (!isMatch) {
      return res.status(401).json({ message: ['Credenciales inválidas'] });
    }

    const token = await createAccessToken({
      id: String(userFound._id),
      rol: userFound.Rol,
    });
    res.cookie('token', token, cookieOptions);

    res.json(datosUsuario(userFound));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: ['Error interno del servidor'] });
  }
};

export const logout = (req, res) => {
  res.clearCookie('token', cookieOptions);
  res.sendStatus(200);
};

export const profile = (req, res) => {
  res.json(datosUsuario(req.user));
};