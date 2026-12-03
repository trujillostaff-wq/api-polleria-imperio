/**
 * Middleware para rutas no encontradas (404).
 */
const noEncontrado = (req, res) => {
  res.status(404).json({
    ok: false,
    mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
  });
};

/**
 * Middleware centralizado de manejo de errores.
 */
const manejadorErrores = (err, req, res, next) => {
  // Error de JSON mal formado en el cuerpo de la solicitud
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      ok: false,
      mensaje: "El cuerpo JSON de la solicitud esta mal formado."
    });
  }

  // Error de llave unica duplicada en MySQL
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      ok: false,
      mensaje: "Ya existe un registro con el mismo valor unico."
    });
  }

  // Error de llave foranea invalida en MySQL
  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({
      ok: false,
      mensaje: "Referencia invalida: el registro relacionado no existe."
    });
  }

  // Errores controlados lanzados desde modelos o controladores
  if (err.status) {
    return res.status(err.status).json({
      ok: false,
      mensaje: err.message
    });
  }

  console.error("[ERROR]", err);

  return res.status(500).json({
    ok: false,
    mensaje: "Error interno del servidor."
  });
};

module.exports = {
  noEncontrado,
  manejadorErrores
};
