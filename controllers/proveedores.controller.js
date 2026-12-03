const ProveedorModel = require("../models/proveedor.model");

const listar = async (req, res, next) => {
  try {
    const { buscar = "", pagina = 1, limite = 10 } = req.query;
    const resultado = await ProveedorModel.listar({ buscar, pagina, limite });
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
    const datos = await ProveedorModel.listarResumen();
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
    const proveedor = await ProveedorModel.obtenerPorId(Number(req.params.id));
    if (!proveedor) {
      return res.status(404).json({
        ok: false,
        mensaje: "Proveedor no encontrado."
      });
    }
    return res.status(200).json({
      ok: true,
      datos: proveedor
    });
  } catch (error) {
    return next(error);
  }
};

const crear = async (req, res, next) => {
  try {
    const { ruc, razon_social, contacto, telefono, correo, rubro, direccion } = req.body;

    if (await ProveedorModel.existeRuc(ruc)) {
      return res.status(409).json({
        ok: false,
        mensaje: `Ya existe un proveedor registrado con el RUC ${ruc}.`
      });
    }

    const nuevo = await ProveedorModel.crear({
      ruc,
      razon_social,
      contacto,
      telefono,
      correo,
      rubro,
      direccion
    });

    return res.status(201).json({
      ok: true,
      mensaje: "Proveedor registrado correctamente.",
      datos: nuevo
    });
  } catch (error) {
    return next(error);
  }
};

const actualizarCompleto = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { ruc, razon_social, contacto, telefono, correo, rubro, direccion } = req.body;

    const existente = await ProveedorModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json({
        ok: false,
        mensaje: "Proveedor no encontrado."
      });
    }

    if (await ProveedorModel.existeRuc(ruc, id)) {
      return res.status(409).json({
        ok: false,
        mensaje: `Ya existe otro proveedor con el RUC ${ruc}.`
      });
    }

    const actualizado = await ProveedorModel.actualizarCompleto(id, {
      ruc,
      razon_social,
      contacto,
      telefono,
      correo,
      rubro,
      direccion
    });

    return res.status(200).json({
      ok: true,
      mensaje: "Proveedor actualizado completamente.",
      datos: actualizado
    });
  } catch (error) {
    return next(error);
  }
};

const actualizarParcial = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const camposPermitidos = ["ruc", "razon_social", "contacto", "telefono", "correo", "rubro", "direccion"];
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

    const existente = await ProveedorModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json({
        ok: false,
        mensaje: "Proveedor no encontrado."
      });
    }

    if (datosActualizar.ruc && (await ProveedorModel.existeRuc(datosActualizar.ruc, id))) {
      return res.status(409).json({
        ok: false,
        mensaje: `Ya existe otro proveedor con el RUC ${datosActualizar.ruc}.`
      });
    }

    const actualizado = await ProveedorModel.actualizarParcial(id, datosActualizar);

    return res.status(200).json({
      ok: true,
      mensaje: "Proveedor actualizado parcialmente.",
      datos: actualizado
    });
  } catch (error) {
    return next(error);
  }
};

const eliminar = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const eliminado = await ProveedorModel.eliminarLogico(id);

    if (!eliminado) {
      return res.status(404).json({
        ok: false,
        mensaje: "Proveedor no encontrado o ya fue eliminado."
      });
    }

    return res.status(200).json({
      ok: true,
      mensaje: "Proveedor eliminado logicamente (activo = 0)."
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
