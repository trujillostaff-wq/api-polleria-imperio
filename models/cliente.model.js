const pool = require("../config/db");

const listar = async ({ buscar = "", pagina = 1, limite = 10 }) => {
  const pag = Math.max(parseInt(pagina, 10) || 1, 1);
  const lim = Math.min(Math.max(parseInt(limite, 10) || 10, 1), 100);
  const offset = (pag - 1) * lim;
  const termino = `%${buscar.trim()}%`;

  const where = buscar.trim()
    ? "WHERE activo = 1 AND (documento LIKE ? OR nombres LIKE ? OR telefono LIKE ? OR direccion LIKE ?)"
    : "WHERE activo = 1";
  const params = buscar.trim() ? [termino, termino, termino, termino] : [];

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM sti_g01_clientes ${where}`,
    params
  );
  const total = countRows[0].total;

  const [datos] = await pool.execute(
    `SELECT id, documento, nombres, telefono, correo, direccion, referencia, puntos_fidelidad, activo
     FROM sti_g01_clientes
     ${where}
     ORDER BY id DESC
     LIMIT ${lim} OFFSET ${offset}`,
    params
  );

  return {
    datos,
    paginacion: {
      pagina: pag,
      limite: lim,
      total,
      totalPaginas: Math.ceil(total / lim) || 1
    }
  };
};

const listarResumen = async () => {
  const [filas] = await pool.execute(
    `SELECT id, documento, nombres
     FROM sti_g01_clientes
     WHERE activo = 1
     ORDER BY nombres ASC`
  );
  return filas;
};

const obtenerPorId = async (id) => {
  const [filas] = await pool.execute(
    `SELECT id, documento, nombres, telefono, correo, direccion, referencia, puntos_fidelidad, activo
     FROM sti_g01_clientes
     WHERE id = ? AND activo = 1
     LIMIT 1`,
    [id]
  );
  return filas[0] || null;
};

const existeDocumento = async (documento, excluirId = null) => {
  const sql = excluirId
    ? "SELECT id FROM sti_g01_clientes WHERE documento = ? AND id <> ? LIMIT 1"
    : "SELECT id FROM sti_g01_clientes WHERE documento = ? LIMIT 1";
  const params = excluirId ? [documento, excluirId] : [documento];
  const [filas] = await pool.execute(sql, params);
  return filas.length > 0;
};

const existeActivo = async (id) => {
  const [filas] = await pool.execute(
    "SELECT id FROM sti_g01_clientes WHERE id = ? AND activo = 1 LIMIT 1",
    [id]
  );
  return filas.length > 0;
};

const crear = async ({
  documento,
  nombres,
  telefono,
  correo,
  direccion,
  referencia,
  puntos_fidelidad = 0
}) => {
  const [resultado] = await pool.execute(
    `INSERT INTO sti_g01_clientes
       (documento, nombres, telefono, correo, direccion, referencia, puntos_fidelidad)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [documento, nombres, telefono, correo || null, direccion, referencia, Number(puntos_fidelidad) || 0]
  );
  return obtenerPorId(resultado.insertId);
};

const actualizarCompleto = async (
  id,
  { documento, nombres, telefono, correo, direccion, referencia, puntos_fidelidad = 0 }
) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g01_clientes
     SET documento = ?, nombres = ?, telefono = ?, correo = ?, direccion = ?, referencia = ?, puntos_fidelidad = ?
     WHERE id = ? AND activo = 1`,
    [documento, nombres, telefono, correo || null, direccion, referencia, Number(puntos_fidelidad) || 0, id]
  );
  if (resultado.affectedRows === 0) return null;
  return obtenerPorId(id);
};

const actualizarParcial = async (id, campos) => {
  const permitidos = [
    "documento",
    "nombres",
    "telefono",
    "correo",
    "direccion",
    "referencia",
    "puntos_fidelidad"
  ];
  const sets = [];
  const valores = [];

  for (const campo of permitidos) {
    if (Object.prototype.hasOwnProperty.call(campos, campo)) {
      sets.push(`${campo} = ?`);
      if (campo === "correo" && !campos[campo]) {
        valores.push(null);
      } else if (campo === "puntos_fidelidad") {
        valores.push(Number(campos[campo]));
      } else {
        valores.push(campos[campo]);
      }
    }
  }

  if (sets.length === 0) return obtenerPorId(id);

  valores.push(id);
  const [resultado] = await pool.execute(
    `UPDATE sti_g01_clientes SET ${sets.join(", ")} WHERE id = ? AND activo = 1`,
    valores
  );
  if (resultado.affectedRows === 0) return null;
  return obtenerPorId(id);
};

const eliminarLogico = async (id) => {
  const [resultado] = await pool.execute(
    "UPDATE sti_g01_clientes SET activo = 0 WHERE id = ? AND activo = 1",
    [id]
  );
  return resultado.affectedRows > 0;
};

module.exports = {
  listar,
  listarResumen,
  obtenerPorId,
  existeDocumento,
  existeActivo,
  crear,
  actualizarCompleto,
  actualizarParcial,
  eliminarLogico
};
