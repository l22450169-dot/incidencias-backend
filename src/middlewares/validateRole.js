export const requireRole = (...rolesPermitidos) => (req, res, next) => {
  if (!rolesPermitidos.includes(req.user.Rol)) {
    return res.status(403).json({ message: ['Acceso denegado'] });
  }
  next();
};