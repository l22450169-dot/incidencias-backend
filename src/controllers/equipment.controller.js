import Equipment from '../models/equipment.models.js';
import Category from '../models/category.models.js';
import Incident from '../models/incident.models.js';

const camposCategoria = 'CodigoCategoria Nombre NivelRiesgo Activo';

const esIdValido = (id) => /^[a-f\d]{24}$/i.test(id);

const datosEquipo = (equipment) => {
  const categoria = equipment.Id_Category;
  return {
    id: equipment._id,
    CodigoEquipo: equipment.CodigoEquipo,
    Nombre: equipment.Nombre,
    Activo: equipment.Activo,
    Categoria: categoria
      ? {
          id: categoria._id,
          CodigoCategoria: categoria.CodigoCategoria,
          Nombre: categoria.Nombre,
          NivelRiesgo: categoria.NivelRiesgo,
          Activo: categoria.Activo,
        }
      : null,
  };
};

const responderError = (error, res) => {
  if (error.code === 11000) {
    return res.status(409).json({ message: ['El código de equipo ya existe'] });
  }
  if (error.name === 'ValidationError') {
    const mensajes = Object.values(error.errors).map((e) => e.message);
    return res.status(400).json({ message: mensajes });
  }
  console.error(error);
  return res.status(500).json({ message: ['Error interno del servidor'] });
};

// Devuelve null si la categoría sirve, o el error que hay que responder
const errorDeCategoria = async (idCategoria) => {
  const categoria = await Category.findById(idCategoria);
  if (!categoria) {
    return { status: 400, message: ['La categoría no existe'] };
  }
  if (!categoria.Activo) {
    return { status: 409, message: ['La categoría está inactiva'] };
  }
  return null;
};

export const getEquipment = async (req, res) => {
  try {
    const verTodos = req.user.Rol === 'Manager' && req.query.todas === 'true';
    const filtro = verTodos ? {} : { Activo: true };

    const lista = await Equipment.find(filtro)
      .populate('Id_Category', camposCategoria)
      .sort({ CodigoEquipo: 1 });

    res.json(lista.map(datosEquipo));
  } catch (error) {
    responderError(error, res);
  }
};

export const getEquipmentByCode = async (req, res) => {
  const codigo = String(req.params.codigo).trim().toUpperCase();

  try {
    const equipment = await Equipment.findOne({
      CodigoEquipo: codigo,
      Activo: true,
    }).populate('Id_Category', camposCategoria);

    if (!equipment) {
      return res.status(404).json({ message: ['Equipo no encontrado o inactivo'] });
    }

    res.json(datosEquipo(equipment));
  } catch (error) {
    responderError(error, res);
  }
};

export const createEquipment = async (req, res) => {
  const { Id_Category, CodigoEquipo, Nombre } = req.body;

  try {
    const problema = await errorDeCategoria(Id_Category);
    if (problema) {
      return res.status(problema.status).json({ message: problema.message });
    }

    const newEquipment = new Equipment({ Id_Category, CodigoEquipo, Nombre });
    const equipmentSaved = await newEquipment.save();
    await equipmentSaved.populate('Id_Category', camposCategoria);

    res.status(201).json(datosEquipo(equipmentSaved));
  } catch (error) {
    responderError(error, res);
  }
};

export const updateEquipment = async (req, res) => {
  const { id } = req.params;
  const { Id_Category, Nombre } = req.body;

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }

  try {
    const equipment = await Equipment.findById(id);
    if (!equipment) {
      return res.status(404).json({ message: ['Equipo no encontrado'] });
    }

    if (
      Id_Category !== undefined &&
      String(equipment.Id_Category) !== Id_Category.toLowerCase()
    ) {
      const problema = await errorDeCategoria(Id_Category);
      if (problema) {
        return res.status(problema.status).json({ message: problema.message });
      }
      equipment.Id_Category = Id_Category;
    }

    if (Nombre !== undefined) equipment.Nombre = Nombre;

    const equipmentSaved = await equipment.save();
    await equipmentSaved.populate('Id_Category', camposCategoria);

    res.json(datosEquipo(equipmentSaved));
  } catch (error) {
    responderError(error, res);
  }
};

export const setEquipmentStatus = async (req, res) => {
  const { id } = req.params;
  const { Activo } = req.body ?? {};

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }
  if (typeof Activo !== 'boolean') {
    return res.status(400).json({ message: ['El campo Activo debe ser true o false'] });
  }

  try {
    const equipment = await Equipment.findById(id);
    if (!equipment) {
      return res.status(404).json({ message: ['Equipo no encontrado'] });
    }

    if (Activo === true) {
      const categoria = await Category.findById(equipment.Id_Category);
      if (!categoria || !categoria.Activo) {
        return res.status(409).json({
          message: ['No se puede activar: la categoría del equipo está inactiva'],
        });
      }
    }

    equipment.Activo = Activo;
    const equipmentSaved = await equipment.save();
    await equipmentSaved.populate('Id_Category', camposCategoria);

    res.json(datosEquipo(equipmentSaved));
  } catch (error) {
    responderError(error, res);
  }
};

export const deleteEquipment = async (req, res) => {
  const { id } = req.params;

  if (!esIdValido(id)) {
    return res.status(400).json({ message: ['Id inválido'] });
  }

  try {
    const equipment = await Equipment.findById(id);
    if (!equipment) {
      return res.status(404).json({ message: ['Equipo no encontrado'] });
    }

       const totalReportes = await Incident.countDocuments({
      Id_Equipment: equipment._id,
    });
    if (totalReportes > 0) {
      return res.status(409).json({
        message: ['No se puede eliminar: el equipo tiene reportes asociados'],
      });
    }
    
    await equipment.deleteOne();

    res.json({ message: 'Equipo eliminado', id: equipment._id });
  } catch (error) {
    responderError(error, res);
  }
};