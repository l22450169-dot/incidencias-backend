import { ZodError } from 'zod';

export const validateSchema = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body ?? {});
    next();
  } catch (error) {
    if (error instanceof ZodError) {
      return res
        .status(400)
        .json({ message: error.issues.map((issue) => issue.message) });
    }
    console.error(error);
    return res.status(500).json({ message: ['Error interno del servidor'] });
  }
};