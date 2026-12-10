import jwt from 'jsonwebtoken';
import { TOKEN_SECRET } from '../config.js';
import User from '../models/user.models.js';

export const authRequired = async (req, res, next) => {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({ message: ['No autorizado'] });
  }

  try {
    const decoded = jwt.verify(token, TOKEN_SECRET, { algorithms: ['HS256'] });

    const user = await User.findById(decoded.id);
    if (!user || !user.Activo) {
      return res.status(401).json({ message: ['No autorizado'] });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: ['No autorizado'] });
  }
};