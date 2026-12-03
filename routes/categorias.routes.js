const express = require("express");
const CategoriasController = require("../controllers/categorias.controller");
const { verificarToken } = require("../middlewares/auth.middleware");

const router = express.Router();

router.get("/resumen", verificarToken, CategoriasController.resumen);

module.exports = router;
