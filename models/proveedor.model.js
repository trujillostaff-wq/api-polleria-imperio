const pool = require("../config/db");

const listar = async ({ buscar = "", pagina = 1, limite = 10 }) => {
  const pag = Math.max(parseInt(pagina, 10) || 1, 1);
  const lim = Math.min(Math.max(parseInt(limite, 10) || 10, 1), 100);
  const offset = (pag - 1) * lim;
  const termino = `%${buscar.trim()}%`;

  const where = buscar.trim()
    ? "WHERE activo = 1 AND (ruc LIKE ? OR razon_social LIKE ? OR contacto LIKE ? OR rubro LIKE ?)"
    : "WHERE activo = 1";
  const params = buscar.trim() ? [termino, termino, termino, termino] : [];

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM sti_g01_proveedores ${where}`,
    params
  );
  const total = countRows[0].total;

  const [datos] = await pool.execute(
    `SELECT id, ruc, razon_social, contacto, telefono, correo, rubro, direccion, activo
     FROM sti_g01_proveedores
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
    `SELECT id, ruc, razon_social
     FROM sti_g01_proveedores
     WHERE activo = 1
     ORDER BY razon_social ASC`
  );
  return filas;
};

const obtenerPorId = async (id) => {
  const [filas] = await pool.execute(
    `SELECT id, ruc, razon_social, contacto, telefono, correo, rubro, direccion, activo
     FROM sti_g01_proveedores
     WHERE id = ? AND activo = 1
     LIMIT 1`,
    [id]
  );
  return filas[0] || null;
};

const existeRuc = async (ruc, excluirId = null) => {
  const sql = excluirId
    ? "SELECT id FROM sti_g01_proveedores WHERE ruc = ? AND id <> ? LIMIT 1"
    : "SELECT id FROM sti_g01_proveedores WHERE ruc = ? LIMIT 1";
  const params = excluirId ? [ruc, excluirId] : [ruc];
  const [filas] = await pool.execute(sql, params);
  return filas.length > 0;
};

const existeActivo = async (id) => {
  const [filas] = await pool.execute(
    "SELECT id FROM sti_g01_proveedores WHERE id = ? AND activo = 1 LIMIT 1",
    [id]
  );
  return filas.length > 0;
};

const crear = async ({ ruc, razon_social, contacto, telefono, correo, rubro, direccion }) => {
  const [resultado] = await pool.execute(
    `INSERT INTO sti_g01_proveedores (ruc, razon_social, contacto, telefono, correo, rubro, direccion)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [ruc, razon_social, contacto, telefono, correo || null, rubro, direccion]
  );
  return obtenerPorId(resultado.insertId);
};

const actualizarCompleto = async (id, { ruc, razon_social, contacto, telefono, correo, rubro, direccion }) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g01_proveedores
     SET ruc = ?, razon_social = ?, contacto = ?, telefono = ?, correo = ?, rubro = ?, direccion = ?
     WHERE id = ? AND activo = 1`,
    [ruc, razon_social, contacto, telefono, correo || null, rubro, direccion, id]
  );
  if (resultado.affectedRows === 0) return null;
  return obtenerPorId(id);
};

const actualizarParcial = async (id, campos) => {
  const permitidos = ["ruc", "razon_social", "contacto", "telefono", "correo", "rubro", "direccion"];
  const sets = [];
  const valores = [];

  for (const campo of permitidos) {
    if (Object.prototype.hasOwnProperty.call(campos, campo)) {
      sets.push(`${campo} = ?`);
      valores.push(campo === "correo" && !campos[campo] ? null : campos[campo]);
    }
  }

  if (sets.length === 0) return obtenerPorId(id);

  valores.push(id);
  const [resultado] = await pool.execute(
    `UPDATE sti_g01_proveedores SET ${sets.join(", ")} WHERE id = ? AND activo = 1`,
    valores
  );
  if (resultado.affectedRows === 0) return null;
  return obtenerPorId(id);
};

const eliminarLogico = async (id) => {
  const [resultado] = await pool.execute(
    "UPDATE sti_g01_proveedores SET activo = 0 WHERE id = ? AND activo = 1",
    [id]
  );
  return resultado.affectedRows > 0;
};

module.exports = {
  listar,
  listarResumen,
  obtenerPorId,
  existeRuc,
  existeActivo,
  crear,
  actualizarCompleto,
  actualizarParcial,
  eliminarLogico
};
