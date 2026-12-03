const jwt = require("jsonwebtoken");

/**
 * Verifica que la solicitud incluya un token JWT valido en el encabezado Authorization.
 * Formato esperado: Authorization: Bearer <token>
 */
const verificarToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      ok: false,
      mensaje: "Token de autenticacion requerido. Inicie sesion para continuar."
    });
  }

  const token = authHeader.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      ok: false,
      mensaje: "Token de autenticacion vacio o mal formado."
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = payload;
    return next();
  } catch (error) {
    const mensaje =
      error.name === "TokenExpiredError"
        ? "El token ha expirado. Vuelva a iniciar sesion."
        : "Token invalido.";

    return res.status(401).json({
      ok: false,
      mensaje
    });
  }
};

/**
 * Restringe el acceso a los roles permitidos (ej. verificarRol("ADMIN") o verificarRol("ADMIN", "CAJERO")).
 */
const verificarRol = (...rolesPermitidos) => {
  return (req, res, next) => {
    if (!req.usuario || !req.usuario.rol) {
      return res.status(401).json({
        ok: false,
        mensaje: "Usuario no autenticado."
      });
    }

    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        ok: false,
        mensaje: `Acceso denegado. Se requiere rol: ${rolesPermitidos.join(" o ")}.`
      });
    }

    return next();
  };
};

module.exports = {
  verificarToken,
  verificarRol
};
