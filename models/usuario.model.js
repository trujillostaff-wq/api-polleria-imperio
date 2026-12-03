const pool = require("../config/db");

/**
 * Busca un usuario activo por su nombre de usuario incluyendo su rol.
 */
const buscarPorUsuario = async (usuario) => {
  const [filas] = await pool.execute(
    `SELECT u.id, u.usuario, u.nombre_completo, u.password, u.rol_id, u.activo,
            r.nombre AS rol
     FROM sti_g01_usuarios u
     INNER JOIN sti_g01_roles r ON r.id = u.rol_id
     WHERE u.usuario = ? AND u.activo = 1 AND r.activo = 1
     LIMIT 1`,
    [usuario]
  );

  return filas[0] || null;
};

module.exports = {
  buscarPorUsuario
};
