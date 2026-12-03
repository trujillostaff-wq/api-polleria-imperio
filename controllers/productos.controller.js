const ProductoModel = require("../models/producto.model");
const CategoriaModel = require("../models/categoria.model");
const ProveedorModel = require("../models/proveedor.model");

const listar = async (req, res, next) => {
  try {
    const { buscar = "", pagina = 1, limite = 10 } = req.query;
    const resultado = await ProductoModel.listar({ buscar, pagina, limite });
    return res.status(200).json({
      ok: true,
      ...resultado
    });
  } catch (error) {
    return next(error);
  }
};

const resumen = async (req, res, next) => {
  try {
    const datos = await ProductoModel.listarResumen();
    return res.status(200).json({
      ok: true,
      datos
    });
  } catch (error) {
    return next(error);
  }
};

const obtener = async (req, res, next) => {
  try {
    const producto = await ProductoModel.obtenerPorId(Number(req.params.id));
    if (!producto) {
      return res.status(404).json({
        ok: false,
        mensaje: "Producto no encontrado."
      });
    }
    return res.status(200).json({
      ok: true,
      datos: producto
    });
  } catch (error) {
    return next(error);
  }
};

const crear = async (req, res, next) => {
  try {
    const { codigo, nombre, descripcion, precio, stock, categoria_id, proveedor_id } = req.body;

    if (await ProductoModel.existeCodigo(codigo)) {
      return res.status(409).json({
        ok: false,
        mensaje: `Ya existe un producto registrado con el codigo ${codigo}.`
      });
    }

    if (!(await CategoriaModel.existeActiva(Number(categoria_id)))) {
      return res.status(400).json({
        ok: false,
        mensaje: "La categoria seleccionada no existe o esta inactiva."
      });
    }

    if (!(await ProveedorModel.existeActivo(Number(proveedor_id)))) {
      return res.status(400).json({
        ok: false,
        mensaje: "El proveedor seleccionado no existe o esta inactivo."
      });
    }

    const nuevo = await ProductoModel.crear({
      codigo,
      nombre,
      descripcion,
      precio,
      stock,
      categoria_id,
      proveedor_id
    });

    return res.status(201).json({
      ok: true,
      mensaje: "Producto registrado correctamente.",
      datos: nuevo
    });
  } catch (error) {
    return next(error);
  }
};

const actualizarCompleto = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { codigo, nombre, descripcion, precio, stock, categoria_id, proveedor_id } = req.body;

    const existente = await ProductoModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json({
        ok: false,
        mensaje: "Producto no encontrado."
      });
    }

    if (await ProductoModel.existeCodigo(codigo, id)) {
      return res.status(409).json({
        ok: false,
        mensaje: `Ya existe otro producto con el codigo ${codigo}.`
      });
    }

    if (!(await CategoriaModel.existeActiva(Number(categoria_id)))) {
      return res.status(400).json({
        ok: false,
        mensaje: "La categoria seleccionada no existe o esta inactiva."
      });
    }

    if (!(await ProveedorModel.existeActivo(Number(proveedor_id)))) {
      return res.status(400).json({
        ok: false,
        mensaje: "El proveedor seleccionado no existe o esta inactivo."
      });
    }

    const actualizado = await ProductoModel.actualizarCompleto(id, {
      codigo,
      nombre,
      descripcion,
      precio,
      stock,
      categoria_id,
      proveedor_id
    });

    return res.status(200).json({
      ok: true,
      mensaje: "Producto actualizado completamente.",
      datos: actualizado
    });
  } catch (error) {
    return next(error);
  }
};

const actualizarParcial = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const camposPermitidos = [
      "codigo",
      "nombre",
      "descripcion",
      "precio",
      "stock",
      "categoria_id",
      "proveedor_id"
    ];
    const datosActualizar = {};

    for (const campo of camposPermitidos) {
      if (Object.prototype.hasOwnProperty.call(req.body, campo)) {
        datosActualizar[campo] = req.body[campo];
      }
    }

    if (Object.keys(datosActualizar).length === 0) {
      return res.status(400).json({
        ok: false,
        mensaje: "Debe enviar al menos un campo valido para actualizar."
      });
    }

    const existente = await ProductoModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json({
        ok: false,
        mensaje: "Producto no encontrado."
      });
    }

    if (datosActualizar.codigo && (await ProductoModel.existeCodigo(datosActualizar.codigo, id))) {
      return res.status(409).json({
        ok: false,
        mensaje: `Ya existe otro producto con el codigo ${datosActualizar.codigo}.`
      });
    }

    if (
      datosActualizar.categoria_id !== undefined &&
      !(await CategoriaModel.existeActiva(Number(datosActualizar.categoria_id)))
    ) {
      return res.status(400).json({
        ok: false,
        mensaje: "La categoria seleccionada no existe o esta inactiva."
      });
    }

    if (
      datosActualizar.proveedor_id !== undefined &&
      !(await ProveedorModel.existeActivo(Number(datosActualizar.proveedor_id)))
    ) {
      return res.status(400).json({
        ok: false,
        mensaje: "El proveedor seleccionado no existe o esta inactivo."
      });
    }

    const actualizado = await ProductoModel.actualizarParcial(id, datosActualizar);

    return res.status(200).json({
      ok: true,
      mensaje: "Producto actualizado parcialmente.",
      datos: actualizado
    });
  } catch (error) {
    return next(error);
  }
};

const eliminar = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const eliminado = await ProductoModel.eliminarLogico(id);

    if (!eliminado) {
      return res.status(404).json({
        ok: false,
        mensaje: "Producto no encontrado o ya fue eliminado."
      });
    }

    return res.status(200).json({
      ok: true,
      mensaje: "Producto eliminado logicamente (activo = 0)."
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  listar,
  resumen,
  obtener,
  crear,
  actualizarCompleto,
  actualizarParcial,
  eliminar
};
