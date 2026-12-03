const express = require("express");
const { body, param } = require("express-validator");
const ClientesController = require("../controllers/clientes.controller");
const { verificarToken, verificarRol } = require("../middlewares/auth.middleware");
const { manejarValidacion } = require("../middlewares/validar.middleware");

const router = express.Router();

const validarId = [
  param("id").isInt({ min: 1 }).withMessage("El id debe ser un numero entero positivo.")
];

const validarClienteCompleto = [
  body("documento")
    .trim()
    .matches(/^\d{8,11}$/)
    .withMessage("El documento debe tener entre 8 y 11 digitos numericos (DNI o RUC)."),
  body("nombres")
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("El campo nombres es obligatorio (3 a 100 caracteres)."),
  body("telefono")
    .trim()
    .isLength({ min: 6, max: 15 })
    .withMessage("El telefono es obligatorio (6 a 15 caracteres)."),
  body("correo")
    .optional({ values: "falsy" })
    .trim()
    .isEmail()
    .withMessage("El correo debe tener un formato valido.")
    .isLength({ max: 100 }),
  body("direccion")
    .trim()
    .isLength({ min: 5, max: 150 })
    .withMessage("La direccion es obligatoria (5 a 150 caracteres)."),
  body("referencia")
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage("La referencia es obligatoria (3 a 120 caracteres)."),
  body("puntos_fidelidad")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Los puntos de fidelidad deben ser un entero mayor o igual a 0.")
];

const validarClienteParcial = [
  body("documento")
    .optional()
    .trim()
    .matches(/^\d{8,11}$/)
    .withMessage("El documento debe tener entre 8 y 11 digitos numericos."),
  body("nombres")
    .optional()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("El campo nombres debe tener entre 3 y 100 caracteres."),
  body("telefono")
    .optional()
    .trim()
    .isLength({ min: 6, max: 15 })
    .withMessage("El telefono debe tener entre 6 y 15 caracteres."),
  body("correo")
    .optional({ values: "falsy" })
    .trim()
    .isEmail()
    .withMessage("El correo debe tener un formato valido.")
    .isLength({ max: 100 }),
  body("direccion")
    .optional()
    .trim()
    .isLength({ min: 5, max: 150 })
    .withMessage("La direccion debe tener entre 5 y 150 caracteres."),
  body("referencia")
    .optional()
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage("La referencia debe tener entre 3 y 120 caracteres."),
  body("puntos_fidelidad")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Los puntos de fidelidad deben ser un entero mayor o igual a 0.")
];

// 1. Listado completo con busqueda y paginacion
router.get("/", verificarToken, ClientesController.listar);

// 2. Listado corto (siempre antes de /:id)
router.get("/resumen", verificarToken, ClientesController.resumen);

// 3. Consultar por id
router.get("/:id", verificarToken, validarId, manejarValidacion, ClientesController.obtener);

// 4. Registrar (ADMIN y CAJERO)
router.post(
  "/",
  verificarToken,
  verificarRol("ADMIN", "CAJERO"),
  validarClienteCompleto,
  manejarValidacion,
  ClientesController.crear
);

// 5. Edicion completa (solo ADMIN)
router.put(
  "/:id",
  verificarToken,
  verificarRol("ADMIN"),
  validarId,
  validarClienteCompleto,
  manejarValidacion,
  ClientesController.actualizarCompleto
);

// 6. Edicion parcial (ADMIN y CAJERO)
router.patch(
  "/:id",
  verificarToken,
  verificarRol("ADMIN", "CAJERO"),
  validarId,
  validarClienteParcial,
  manejarValidacion,
  ClientesController.actualizarParcial
);

// 7. Eliminacion logica (solo ADMIN)
router.delete(
  "/:id",
  verificarToken,
  verificarRol("ADMIN"),
  validarId,
  manejarValidacion,
  ClientesController.eliminar
);

module.exports = router;
