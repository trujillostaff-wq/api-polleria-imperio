const PedidoModel = require("../models/pedido.model");
const ClienteModel = require("../models/cliente.model");

const listar = async (req, res, next) => {
  try {
    const { buscar = "", pagina = 1, limite = 10 } = req.query;
    const resultado = await PedidoModel.listar({ buscar, pagina, limite });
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
    const datos = await PedidoModel.listarResumen();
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
    const pedido = await PedidoModel.obtenerPorId(Number(req.params.id));
    if (!pedido) {
      return res.status(404).json({
        ok: false,
        mensaje: "Pedido no encontrado."
      });
    }
    return res.status(200).json({
      ok: true,
      datos: pedido
    });
  } catch (error) {
    return next(error);
  }
};

const crear = async (req, res, next) => {
  try {
    const { codigo_pedido, cliente_id, tipo_atencion, mesa_o_direccion, estado, detalles } = req.body;

    if (await PedidoModel.existeCodigo(codigo_pedido)) {
      return res.status(409).json({
        ok: false,
        mensaje: `Ya existe un pedido registrado con el codigo ${codigo_pedido}.`
      });
    }

    if (!(await ClienteModel.existeActivo(Number(cliente_id)))) {
      return res.status(400).json({
        ok: false,
        mensaje: "El cliente seleccionado no existe o esta inactivo."
      });
    }

    const nuevo = await PedidoModel.crear({
      codigo_pedido,
      cliente_id,
      tipo_atencion,
      mesa_o_direccion,
      estado: estado || "PENDIENTE",
      detalles
    });

    return res.status(201).json({
      ok: true,
      mensaje: "Pedido registrado correctamente.",
      datos: nuevo
    });
  } catch (error) {
    return next(error);
  }
};

const actualizarCompleto = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { codigo_pedido, cliente_id, tipo_atencion, mesa_o_direccion, estado, detalles } = req.body;

    const existente = await PedidoModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json({
        ok: false,
        mensaje: "Pedido no encontrado."
      });
    }

    if (await PedidoModel.existeCodigo(codigo_pedido, id)) {
      return res.status(409).json({
        ok: false,
        mensaje: `Ya existe otro pedido con el codigo ${codigo_pedido}.`
      });
    }

    if (!(await ClienteModel.existeActivo(Number(cliente_id)))) {
      return res.status(400).json({
        ok: false,
        mensaje: "El cliente seleccionado no existe o esta inactivo."
      });
    }

    const actualizado = await PedidoModel.actualizarCompleto(id, {
      codigo_pedido,
      cliente_id,
      tipo_atencion,
      mesa_o_direccion,
      estado,
      detalles
    });

    return res.status(200).json({
      ok: true,
      mensaje: "Pedido actualizado completamente.",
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
      "codigo_pedido",
      "cliente_id",
      "tipo_atencion",
      "mesa_o_direccion",
      "estado",
      "detalles"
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

    const existente = await PedidoModel.obtenerPorId(id);
    if (!existente) {
      return res.status(404).json({
        ok: false,
        mensaje: "Pedido no encontrado."
      });
    }

    if (
      datosActualizar.codigo_pedido &&
      (await PedidoModel.existeCodigo(datosActualizar.codigo_pedido, id))
    ) {
      return res.status(409).json({
        ok: false,
        mensaje: `Ya existe otro pedido con el codigo ${datosActualizar.codigo_pedido}.`
      });
    }

    if (
      datosActualizar.cliente_id !== undefined &&
      !(await ClienteModel.existeActivo(Number(datosActualizar.cliente_id)))
    ) {
      return res.status(400).json({
        ok: false,
        mensaje: "El cliente seleccionado no existe o esta inactivo."
      });
    }

    const actualizado = await PedidoModel.actualizarParcial(id, datosActualizar);

    return res.status(200).json({
      ok: true,
      mensaje: "Pedido actualizado parcialmente.",
      datos: actualizado
    });
  } catch (error) {
    return next(error);
  }
};

const eliminar = async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const eliminado = await PedidoModel.eliminarLogico(id);

    if (!eliminado) {
      return res.status(404).json({
        ok: false,
        mensaje: "Pedido no encontrado o ya fue eliminado."
      });
    }

    return res.status(200).json({
      ok: true,
      mensaje: "Pedido eliminado logicamente (activo = 0)."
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
