const express = require("express");
const { body, param } = require("express-validator");
const ProductosController = require("../controllers/productos.controller");
const { verificarToken, verificarRol } = require("../middlewares/auth.middleware");
const { manejarValidacion } = require("../middlewares/validar.middleware");

const router = express.Router();

const validarId = [
  param("id").isInt({ min: 1 }).withMessage("El id debe ser un numero entero positivo.")
];

const validarProductoCompleto = [
  body("codigo")
    .trim()
    .isLength({ min: 3, max: 20 })
    .withMessage("El codigo es obligatorio (3 a 20 caracteres)."),
  body("nombre")
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("El nombre es obligatorio (3 a 100 caracteres)."),
  body("descripcion")
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage("La descripcion es obligatoria (5 a 200 caracteres)."),
  body("precio")
    .isFloat({ gt: 0 })
    .withMessage("El precio debe ser un numero mayor que 0."),
  body("stock")
    .isInt({ min: 0 })
    .withMessage("El stock debe ser un numero entero mayor o igual a 0."),
  body("categoria_id")
    .isInt({ min: 1 })
    .withMessage("La categoria_id debe ser un numero entero positivo."),
  body("proveedor_id")
    .isInt({ min: 1 })
    .withMessage("El proveedor_id debe ser un numero entero positivo.")
];

const validarProductoParcial = [
  body("codigo")
    .optional()
    .trim()
    .isLength({ min: 3, max: 20 })
    .withMessage("El codigo debe tener entre 3 y 20 caracteres."),
  body("nombre")
    .optional()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("El nombre debe tener entre 3 y 100 caracteres."),
  body("descripcion")
    .optional()
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage("La descripcion debe tener entre 5 y 200 caracteres."),
  body("precio")
    .optional()
    .isFloat({ gt: 0 })
    .withMessage("El precio debe ser un numero mayor que 0."),
  body("stock")
    .optional()
    .isInt({ min: 0 })
    .withMessage("El stock debe ser un numero entero mayor o igual a 0."),
  body("categoria_id")
    .optional()
    .isInt({ min: 1 })
    .withMessage("La categoria_id debe ser un numero entero positivo."),
  body("proveedor_id")
    .optional()
    .isInt({ min: 1 })
    .withMessage("El proveedor_id debe ser un numero entero positivo.")
];

// 1. Listado completo con busqueda y paginacion
router.get("/", verificarToken, ProductosController.listar);

// 2. Listado corto (siempre antes de /:id)
router.get("/resumen", verificarToken, ProductosController.resumen);

// 3. Consultar por id
router.get("/:id", verificarToken, validarId, manejarValidacion, ProductosController.obtener);

// 4. Registrar (solo ADMIN)
router.post(
  "/",
  verificarToken,
  verificarRol("ADMIN"),
  validarProductoCompleto,
  manejarValidacion,
  ProductosController.crear
);

// 5. Edicion completa (solo ADMIN)
router.put(
  "/:id",
  verificarToken,
  verificarRol("ADMIN"),
  validarId,
  validarProductoCompleto,
  manejarValidacion,
  ProductosController.actualizarCompleto
);

// 6. Edicion parcial (ADMIN y CAJERO)
router.patch(
  "/:id",
  verificarToken,
  verificarRol("ADMIN", "CAJERO"),
  validarId,
  validarProductoParcial,
  manejarValidacion,
  ProductosController.actualizarParcial
);

// 7. Eliminacion logica (solo ADMIN)
router.delete(
  "/:id",
  verificarToken,
  verificarRol("ADMIN"),
  validarId,
  manejarValidacion,
  ProductosController.eliminar
);

module.exports = router;
