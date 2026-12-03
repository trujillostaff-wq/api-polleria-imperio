const express = require("express");
const { body, param } = require("express-validator");
const ProveedoresController = require("../controllers/proveedores.controller");
const { verificarToken, verificarRol } = require("../middlewares/auth.middleware");
const { manejarValidacion } = require("../middlewares/validar.middleware");

const router = express.Router();

const validarId = [
  param("id").isInt({ min: 1 }).withMessage("El id debe ser un numero entero positivo.")
];

const validarProveedorCompleto = [
  body("ruc")
    .trim()
    .matches(/^\d{11}$/)
    .withMessage("El RUC debe tener exactamente 11 digitos numericos."),
  body("razon_social")
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage("La razon social es obligatoria (3 a 120 caracteres)."),
  body("contacto")
    .trim()
    .isLength({ min: 3, max: 80 })
    .withMessage("El contacto es obligatorio (3 a 80 caracteres)."),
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
  body("rubro")
    .trim()
    .isLength({ min: 3, max: 60 })
    .withMessage("El rubro es obligatorio (3 a 60 caracteres)."),
  body("direccion")
    .trim()
    .isLength({ min: 5, max: 150 })
    .withMessage("La direccion es obligatoria (5 a 150 caracteres).")
];

const validarProveedorParcial = [
  body("ruc")
    .optional()
    .trim()
    .matches(/^\d{11}$/)
    .withMessage("El RUC debe tener exactamente 11 digitos numericos."),
  body("razon_social")
    .optional()
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage("La razon social debe tener entre 3 y 120 caracteres."),
  body("contacto")
    .optional()
    .trim()
    .isLength({ min: 3, max: 80 })
    .withMessage("El contacto debe tener entre 3 y 80 caracteres."),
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
  body("rubro")
    .optional()
    .trim()
    .isLength({ min: 3, max: 60 })
    .withMessage("El rubro debe tener entre 3 y 60 caracteres."),
  body("direccion")
    .optional()
    .trim()
    .isLength({ min: 5, max: 150 })
    .withMessage("La direccion debe tener entre 5 y 150 caracteres.")
];

// 1. Listado completo con busqueda y paginacion
router.get("/", verificarToken, ProveedoresController.listar);

// 2. Listado corto (siempre antes de /:id)
router.get("/resumen", verificarToken, ProveedoresController.resumen);

// 3. Consultar por id
router.get("/:id", verificarToken, validarId, manejarValidacion, ProveedoresController.obtener);

// 4. Registrar (solo ADMIN)
router.post(
  "/",
  verificarToken,
  verificarRol("ADMIN"),
  validarProveedorCompleto,
  manejarValidacion,
  ProveedoresController.crear
);

// 5. Edicion completa (solo ADMIN)
router.put(
  "/:id",
  verificarToken,
  verificarRol("ADMIN"),
  validarId,
  validarProveedorCompleto,
  manejarValidacion,
  ProveedoresController.actualizarCompleto
);

// 6. Edicion parcial (ADMIN y CAJERO)
router.patch(
  "/:id",
  verificarToken,
  verificarRol("ADMIN", "CAJERO"),
  validarId,
  validarProveedorParcial,
  manejarValidacion,
  ProveedoresController.actualizarParcial
);

// 7. Eliminacion logica (solo ADMIN)
router.delete(
  "/:id",
  verificarToken,
  verificarRol("ADMIN"),
  validarId,
  manejarValidacion,
  ProveedoresController.eliminar
);

module.exports = router;
