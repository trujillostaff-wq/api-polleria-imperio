const express = require("express");
const { body, param } = require("express-validator");
const PedidosController = require("../controllers/pedidos.controller");
const { verificarToken, verificarRol } = require("../middlewares/auth.middleware");
const { manejarValidacion } = require("../middlewares/validar.middleware");

const router = express.Router();

const TIPOS_ATENCION = ["SALON", "LLEVAR", "DELIVERY"];
const ESTADOS_PEDIDO = ["PENDIENTE", "EN_PREPARACION", "ENTREGADO", "CANCELADO"];

const validarId = [
  param("id").isInt({ min: 1 }).withMessage("El id debe ser un numero entero positivo.")
];

const validarPedidoCompleto = [
  body("codigo_pedido")
    .trim()
    .isLength({ min: 4, max: 20 })
    .withMessage("El codigo_pedido es obligatorio (4 a 20 caracteres)."),
  body("cliente_id")
    .isInt({ min: 1 })
    .withMessage("El cliente_id debe ser un numero entero positivo."),
  body("tipo_atencion")
    .isIn(TIPOS_ATENCION)
    .withMessage(`tipo_atencion debe ser uno de: ${TIPOS_ATENCION.join(", ")}.`),
  body("mesa_o_direccion")
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage("mesa_o_direccion es obligatorio (3 a 120 caracteres)."),
  body("estado")
    .optional()
    .isIn(ESTADOS_PEDIDO)
    .withMessage(`estado debe ser uno de: ${ESTADOS_PEDIDO.join(", ")}.`),
  body("detalles")
    .isArray({ min: 1 })
    .withMessage("Debe incluir al menos un item en detalles."),
  body("detalles.*.producto_id")
    .isInt({ min: 1 })
    .withMessage("Cada detalle requiere un producto_id entero positivo."),
  body("detalles.*.cantidad")
    .isInt({ min: 1 })
    .withMessage("Cada detalle requiere una cantidad entera mayor o igual a 1.")
];

const validarPedidoPut = [
  ...validarPedidoCompleto,
  body("estado")
    .isIn(ESTADOS_PEDIDO)
    .withMessage(`estado es obligatorio y debe ser uno de: ${ESTADOS_PEDIDO.join(", ")}.`)
];

const validarPedidoParcial = [
  body("codigo_pedido")
    .optional()
    .trim()
    .isLength({ min: 4, max: 20 })
    .withMessage("codigo_pedido debe tener entre 4 y 20 caracteres."),
  body("cliente_id")
    .optional()
    .isInt({ min: 1 })
    .withMessage("cliente_id debe ser un numero entero positivo."),
  body("tipo_atencion")
    .optional()
    .isIn(TIPOS_ATENCION)
    .withMessage(`tipo_atencion debe ser uno de: ${TIPOS_ATENCION.join(", ")}.`),
  body("mesa_o_direccion")
    .optional()
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage("mesa_o_direccion debe tener entre 3 y 120 caracteres."),
  body("estado")
    .optional()
    .isIn(ESTADOS_PEDIDO)
    .withMessage(`estado debe ser uno de: ${ESTADOS_PEDIDO.join(", ")}.`),
  body("detalles")
    .optional()
    .isArray({ min: 1 })
    .withMessage("Si envia detalles, debe contener al menos un item."),
  body("detalles.*.producto_id")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Cada detalle requiere un producto_id entero positivo."),
  body("detalles.*.cantidad")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Cada detalle requiere una cantidad entera mayor o igual a 1.")
];

// 1. Listado completo con busqueda y paginacion
router.get("/", verificarToken, PedidosController.listar);

// 2. Listado corto (siempre antes de /:id)
router.get("/resumen", verificarToken, PedidosController.resumen);

// 3. Consultar por id (incluye detalle_pedidos)
router.get("/:id", verificarToken, validarId, manejarValidacion, PedidosController.obtener);

// 4. Registrar con transaccion SQL (ADMIN y CAJERO)
router.post(
  "/",
  verificarToken,
  verificarRol("ADMIN", "CAJERO"),
  validarPedidoCompleto,
  manejarValidacion,
  PedidosController.crear
);

// 5. Edicion completa con transaccion SQL (solo ADMIN)
router.put(
  "/:id",
  verificarToken,
  verificarRol("ADMIN"),
  validarId,
  validarPedidoPut,
  manejarValidacion,
  PedidosController.actualizarCompleto
);

// 6. Edicion parcial (ADMIN y CAJERO)
router.patch(
  "/:id",
  verificarToken,
  verificarRol("ADMIN", "CAJERO"),
  validarId,
  validarPedidoParcial,
  manejarValidacion,
  PedidosController.actualizarParcial
);

// 7. Eliminacion logica (solo ADMIN)
router.delete(
  "/:id",
  verificarToken,
  verificarRol("ADMIN"),
  validarId,
  manejarValidacion,
  PedidosController.eliminar
);

module.exports = router;
