export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === 'entity.parse.failed') {
    return res
      .status(400)
      .json({ message: ['El cuerpo de la petición no es un JSON válido'] });
  }

  if (err.type === 'entity.too.large') {
    return res
      .status(413)
      .json({ message: ['La petición es demasiado grande'] });
  }

  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ message: ['Petición no válida'] });
  }

  // Cualquier otro error: el detalle solo se imprime en la terminal
  console.error(err);
  res.status(500).json({ message: ['Error interno del servidor'] });
};