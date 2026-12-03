const express = require("express");
const { body } = require("express-validator");
const AuthController = require("../controllers/auth.controller");
const { verificarToken } = require("../middlewares/auth.middleware");
const { manejarValidacion } = require("../middlewares/validar.middleware");

const router = express.Router();

router.post(
  "/login",
  [
    body("usuario")
      .trim()
      .notEmpty()
      .withMessage("El campo usuario es obligatorio."),
    body("password")
      .isString()
      .notEmpty()
      .withMessage("El campo password es obligatorio.")
  ],
  manejarValidacion,
  AuthController.login
);

router.get("/perfil", verificarToken, AuthController.perfil);

module.exports = router;
