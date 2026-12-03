const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const UsuarioModel = require("../models/usuario.model");

/**
 * POST /api/v1/auth/login
 * Valida usuario y password con bcrypt y emite un JWT con id, usuario y rol.
 */
const login = async (req, res, next) => {
  try {
    const { usuario, password } = req.body;

    const user = await UsuarioModel.buscarPorUsuario(usuario);
    if (!user) {
      return res.status(401).json({
        ok: false,
        mensaje: "Credenciales incorrectas."
      });
    }

    const coincide = await bcrypt.compare(password, user.password);
    if (!coincide) {
      return res.status(401).json({
        ok: false,
        mensaje: "Credenciales incorrectas."
      });
    }

    const payload = {
      id: user.id,
      usuario: user.usuario,
      nombre_completo: user.nombre_completo,
      rol: user.rol
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "2h"
    });

    return res.status(200).json({
      ok: true,
      mensaje: "Inicio de sesion exitoso.",
      token,
      usuario: {
        id: user.id,
        usuario: user.usuario,
        nombre_completo: user.nombre_completo,
        rol: user.rol
      }
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/auth/perfil
 * Devuelve los datos del usuario autenticado segun el token vigente.
 */
const perfil = (req, res) => {
  return res.status(200).json({
    ok: true,
    usuario: req.usuario
  });
};

module.exports = {
  login,
  perfil
};
