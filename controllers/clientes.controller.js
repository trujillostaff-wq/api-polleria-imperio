const ClienteModel = require("../models/cliente.model");

const listar = async (req, res, next) => {
  try {
    const { buscar = "", pagina = 1, limite = 10 } = req.query;
    const resultado = await ClienteModel.listar({ buscar, pagina, limite });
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
    const datos = await ClienteModel.listarResumen();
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
    const cliente = await ClienteModel.obtenerPorId(Number(req.params.id));
    if (!cliente) {
      return res.status(404).json({
        ok: false,
        mensaje: "Cliente no encontrado."
      });
    }
    return res.status(200).json({
      ok: true,
      datos: cliente
    });
  } catch (error) {
    return next(error);
  }
};

const crear = async (req, res, next) => {
  try {
    const { documento, nombres, telefono, correo, direccion, referencia, puntos_fidelidad } = req.body;

    if (await ClienteModel.existeDocumento(documento)) {
      return res.status(409).json({
        ok: false,
        mensaje: `Ya existe un cliente registrado con el documento ${documento}.`
      });
    }

    const nuevo = await ClienteModel.crear({
      documento,
      nombres,
      telefono,
      correo,
      direccion,
      referencia,
      puntos_fidelidad
    });

    return res.status(201).json({
      ok: true,
      mensaje: "Cliente registrado correctamente.",
      datos: nuevo
    });
  } catch (error) {
    return next(error);
  }
};

const actualizarCompleto = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { documento, nombres, telefono, correo, direccion, referencia, puntos_fidelidad } = req.body;

    const existente = await ClienteModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json({
        ok: false,
        mensaje: "Cliente no encontrado."
      });
    }

    if (await ClienteModel.existeDocumento(documento, id)) {
      return res.status(409).json({
        ok: false,
        mensaje: `Ya existe otro cliente con el documento ${documento}.`
      });
    }

    const actualizado = await ClienteModel.actualizarCompleto(id, {
      documento,
      nombres,
      telefono,
      correo,
      direccion,
      referencia,
      puntos_fidelidad
    });

    return res.status(200).json({
      ok: true,
      mensaje: "Cliente actualizado completamente.",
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
      "documento",
      "nombres",
      "telefono",
      "correo",
      "direccion",
      "referencia",
      "puntos_fidelidad"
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

    const existente = await ClienteModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json({
        ok: false,
        mensaje: "Cliente no encontrado."
      });
    }

    if (
      datosActualizar.documento &&
      (await ClienteModel.existeDocumento(datosActualizar.documento, id))
    ) {
      return res.status(409).json({
        ok: false,
        mensaje: `Ya existe otro cliente con el documento ${datosActualizar.documento}.`
      });
    }

    const actualizado = await ClienteModel.actualizarParcial(id, datosActualizar);

    return res.status(200).json({
      ok: true,
      mensaje: "Cliente actualizado parcialmente.",
      datos: actualizado
    });
  } catch (error) {
    return next(error);
  }
};

const eliminar = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const eliminado = await ClienteModel.eliminarLogico(id);

    if (!eliminado) {
      return res.status(404).json({
        ok: false,
        mensaje: "Cliente no encontrado o ya fue eliminado."
      });
    }

    return res.status(200).json({
      ok: true,
      mensaje: "Cliente eliminado logicamente (activo = 0)."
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
