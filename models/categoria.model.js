const pool = require("../config/db");

const listarResumen = async () => {
  const [filas] = await pool.execute(
    `SELECT id, codigo, nombre
     FROM sti_g01_categorias
     WHERE activo = 1
     ORDER BY nombre ASC`
  );
  return filas;
};

const existeActiva = async (id) => {
  const [filas] = await pool.execute(
    "SELECT id FROM sti_g01_categorias WHERE id = ? AND activo = 1 LIMIT 1",
    [id]
  );
  return filas.length > 0;
};

module.exports = {
  listarResumen,
  existeActiva
};
