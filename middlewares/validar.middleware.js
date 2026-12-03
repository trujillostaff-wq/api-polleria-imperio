const { validationResult } = require("express-validator");

/**
 * Revisa los resultados de express-validator y devuelve 400 si hay errores.
 */
const manejarValidacion = (req, res, next) => {
  const errores = validationResult(req);

  if (!errores.isEmpty()) {
    return res.status(400).json({
      ok: false,
      mensaje: "Datos de entrada invalidos.",
      errores: errores.array().map((e) => ({
        campo: e.path,
        mensaje: e.msg
      }))
    });
  }

  return next();
};

module.exports = {
  manejarValidacion
};
