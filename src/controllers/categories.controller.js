import Category from '../models/category.models.js';
import Equipment from '../models/equipment.models.js';

const camposEditables = ['CodigoCategoria', 'Nombre', 'Descripcion', 'NivelRiesgo'];

const esIdValido = (id) => /^[a-f\d]{24}$/i.test(id);

const datosCategoria = (category) => ({
  id: category._id,
  CodigoCategoria: category.CodigoCategoria,
  Nombre: category.Nombre,
  Descripcion: category.Descripcion,
  NivelRiesgo: category.NivelRiesgo,
  Activo: category.Activo,
});

const tomarCampos = (body) => {
  const datos = {};
  for (const campo of camposEditables) {
    if (body?.[campo] !== undefined) datos[campo] = body[campo];
  }
  return datos;
};

const responderError = (error, res) => {
  if (error.code === 11000) {
    return res.status(409).json({ message: ['El código de categoría ya existe'] });
  }
  if (error.name === 'ValidationError') {
    const mensajes = Object.values(error.errors).map((e) => e.message);
    return res.status(400).json({ message: mensajes });
  }
  console.error(error);
  return res.status(500).json({ message: ['Error interno del servidor'] });
};

export const getCategories = async (req, res) => {
  try {
    const verTodas = req.user.Rol === 'Manager' && req.query.todas === 'true';
    const filtro = verTodas ? {} : { Activo: true };

    const categories = await Category.find(filtro).sort({ CodigoCategoria: 1 });
    res.json(categories.map(datosCategoria));
  } catch (error) {
    responderError(error, res);
  }
};

export const createCategory = async (req, res) => {
  try {
    const newCategory = new Category(tomarCampos(req.body));
    const categorySaved = await newCategory.save();
    res.status(201).json(datosCategoria(categorySaved));
  } catch (error) {
    responderError(error, res);
  }
};

export const updateCategory = async (req, res) => {
  const { id } = req.params;
  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }

  try {
    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ message: ['Categoría no encontrada'] });
    }

    category.set(tomarCampos(req.body));
    const categorySaved = await category.save();
    res.json(datosCategoria(categorySaved));
  } catch (error) {
    responderError(error, res);
  }
};

export const setCategoryStatus = async (req, res) => {
  const { id } = req.params;
  const { Activo } = req.body ?? {};

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }
  if (typeof Activo !== 'boolean') {
    return res.status(400).json({ message: ['El campo Activo debe ser true o false'] });
  }

  try {
    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ message: ['Categoría no encontrada'] });
    }

        if (Activo === false) {
      const equiposActivos = await Equipment.countDocuments({
        Id_Category: category._id,
        Activo: true,
      });
      if (equiposActivos > 0) {
        return res.status(409).json({
          message: ['No se puede desactivar: la categoría tiene equipos activos'],
        });
      }
    }

    category.Activo = Activo;
    const categorySaved = await category.save();
    res.json(datosCategoria(categorySaved));
  } catch (error) {
    responderError(error, res);
  }
};
export const deleteCategory = async (req, res) => {
  const { id } = req.params;

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }

  try {
    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ message: ['Categoría no encontrada'] });
    }

       const totalEquipos = await Equipment.countDocuments({
      Id_Category: category._id,
    });
    if (totalEquipos > 0) {
      return res.status(409).json({
        message: ['No se puede eliminar: la categoría tiene equipos asociados'],
      });
    }
    
    await category.deleteOne();

    res.json({ message: 'Categoría eliminada', id: category._id });
  } catch (error) {
    responderError(error, res);
  }
};