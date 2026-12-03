const pool = require("../config/db");

const listar = async ({ buscar = "", pagina = 1, limite = 10 }) => {
  const pag = Math.max(parseInt(pagina, 10) || 1, 1);
  const lim = Math.min(Math.max(parseInt(limite, 10) || 10, 1), 100);
  const offset = (pag - 1) * lim;
  const termino = `%${buscar.trim()}%`;

  const where = buscar.trim()
    ? "WHERE p.activo = 1 AND (p.codigo LIKE ? OR p.nombre LIKE ? OR p.descripcion LIKE ? OR c.nombre LIKE ? OR pr.razon_social LIKE ?)"
    : "WHERE p.activo = 1";
  const params = buscar.trim() ? [termino, termino, termino, termino, termino] : [];

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM sti_g01_productos p
     INNER JOIN sti_g01_categorias c ON c.id = p.categoria_id
     INNER JOIN sti_g01_proveedores pr ON pr.id = p.proveedor_id
     ${where}`,
    params
  );
  const total = countRows[0].total;

  const [datos] = await pool.execute(
    `SELECT p.id, p.codigo, p.nombre, p.descripcion, p.precio, p.stock,
            p.categoria_id, c.nombre AS categoria_nombre,
            p.proveedor_id, pr.razon_social AS proveedor_nombre,
            p.activo
     FROM sti_g01_productos p
     INNER JOIN sti_g01_categorias c ON c.id = p.categoria_id
     INNER JOIN sti_g01_proveedores pr ON pr.id = p.proveedor_id
     ${where}
     ORDER BY p.id DESC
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
    `SELECT id, codigo, nombre, precio, stock
     FROM sti_g01_productos
     WHERE activo = 1
     ORDER BY nombre ASC`
  );
  return filas;
};

const obtenerPorId = async (id) => {
  const [filas] = await pool.execute(
    `SELECT p.id, p.codigo, p.nombre, p.descripcion, p.precio, p.stock,
            p.categoria_id, c.nombre AS categoria_nombre,
            p.proveedor_id, pr.razon_social AS proveedor_nombre,
            p.activo
     FROM sti_g01_productos p
     INNER JOIN sti_g01_categorias c ON c.id = p.categoria_id
     INNER JOIN sti_g01_proveedores pr ON pr.id = p.proveedor_id
     WHERE p.id = ? AND p.activo = 1
     LIMIT 1`,
    [id]
  );
  return filas[0] || null;
};

const existeCodigo = async (codigo, excluirId = null) => {
  const sql = excluirId
    ? "SELECT id FROM sti_g01_productos WHERE codigo = ? AND id <> ? LIMIT 1"
    : "SELECT id FROM sti_g01_productos WHERE codigo = ? LIMIT 1";
  const params = excluirId ? [codigo, excluirId] : [codigo];
  const [filas] = await pool.execute(sql, params);
  return filas.length > 0;
};

const crear = async ({ codigo, nombre, descripcion, precio, stock, categoria_id, proveedor_id }) => {
  const [resultado] = await pool.execute(
    `INSERT INTO sti_g01_productos
       (codigo, nombre, descripcion, precio, stock, categoria_id, proveedor_id)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [codigo, nombre, descripcion, Number(precio), Number(stock), Number(categoria_id), Number(proveedor_id)]
  );
  return obtenerPorId(resultado.insertId);
};

const actualizarCompleto = async (
  id,
  { codigo, nombre, descripcion, precio, stock, categoria_id, proveedor_id }
) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g01_productos
     SET codigo = ?, nombre = ?, descripcion = ?, precio = ?, stock = ?, categoria_id = ?, proveedor_id = ?
     WHERE id = ? AND activo = 1`,
    [codigo, nombre, descripcion, Number(precio), Number(stock), Number(categoria_id), Number(proveedor_id), id]
  );
  if (resultado.affectedRows === 0) return null;
  return obtenerPorId(id);
};

const actualizarParcial = async (id, campos) => {
  const permitidos = [
    "codigo",
    "nombre",
    "descripcion",
    "precio",
    "stock",
    "categoria_id",
    "proveedor_id"
  ];
  const sets = [];
  const valores = [];

  for (const campo of permitidos) {
    if (Object.prototype.hasOwnProperty.call(campos, campo)) {
      sets.push(`${campo} = ?`);
      if (["precio", "stock", "categoria_id", "proveedor_id"].includes(campo)) {
        valores.push(Number(campos[campo]));
      } else {
        valores.push(campos[campo]);
      }
    }
  }

  if (sets.length === 0) return obtenerPorId(id);

  valores.push(id);
  const [resultado] = await pool.execute(
    `UPDATE sti_g01_productos SET ${sets.join(", ")} WHERE id = ? AND activo = 1`,
    valores
  );
  if (resultado.affectedRows === 0) return null;
  return obtenerPorId(id);
};

const eliminarLogico = async (id) => {
  const [resultado] = await pool.execute(
    "UPDATE sti_g01_productos SET activo = 0 WHERE id = ? AND activo = 1",
    [id]
  );
  return resultado.affectedRows > 0;
};

module.exports = {
  listar,
  listarResumen,
  obtenerPorId,
  existeCodigo,
  crear,
  actualizarCompleto,
  actualizarParcial,
  eliminarLogico
};
