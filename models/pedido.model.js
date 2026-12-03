const pool = require("../config/db");

const listar = async ({ buscar = "", pagina = 1, limite = 10 }) => {
  const pag = Math.max(parseInt(pagina, 10) || 1, 1);
  const lim = Math.min(Math.max(parseInt(limite, 10) || 10, 1), 100);
  const offset = (pag - 1) * lim;
  const termino = `%${buscar.trim()}%`;

  const where = buscar.trim()
    ? "WHERE p.activo = 1 AND (p.codigo_pedido LIKE ? OR p.mesa_o_direccion LIKE ? OR p.estado LIKE ? OR p.tipo_atencion LIKE ? OR c.nombres LIKE ?)"
    : "WHERE p.activo = 1";
  const params = buscar.trim() ? [termino, termino, termino, termino, termino] : [];

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM sti_g01_pedidos p
     INNER JOIN sti_g01_clientes c ON c.id = p.cliente_id
     ${where}`,
    params
  );
  const total = countRows[0].total;

  const [datos] = await pool.execute(
    `SELECT p.id, p.codigo_pedido, p.cliente_id, c.nombres AS cliente_nombre,
            p.tipo_atencion, p.mesa_o_direccion, p.total, p.estado, p.fecha_pedido, p.activo
     FROM sti_g01_pedidos p
     INNER JOIN sti_g01_clientes c ON c.id = p.cliente_id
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
    `SELECT id, codigo_pedido, estado, total
     FROM sti_g01_pedidos
     WHERE activo = 1
     ORDER BY id DESC`
  );
  return filas;
};

const obtenerPorId = async (id) => {
  const [filas] = await pool.execute(
    `SELECT p.id, p.codigo_pedido, p.cliente_id, c.nombres AS cliente_nombre,
            p.tipo_atencion, p.mesa_o_direccion, p.total, p.estado, p.fecha_pedido, p.activo
     FROM sti_g01_pedidos p
     INNER JOIN sti_g01_clientes c ON c.id = p.cliente_id
     WHERE p.id = ? AND p.activo = 1
     LIMIT 1`,
    [id]
  );

  if (!filas[0]) return null;

  const [detalles] = await pool.execute(
    `SELECT d.id, d.producto_id, pr.codigo AS producto_codigo, pr.nombre AS producto_nombre,
            d.cantidad, d.precio_unitario, d.subtotal
     FROM sti_g01_detalle_pedidos d
     INNER JOIN sti_g01_productos pr ON pr.id = d.producto_id
     WHERE d.pedido_id = ?
     ORDER BY d.id ASC`,
    [id]
  );

  return {
    ...filas[0],
    detalles
  };
};

const existeCodigo = async (codigo_pedido, excluirId = null) => {
  const sql = excluirId
    ? "SELECT id FROM sti_g01_pedidos WHERE codigo_pedido = ? AND id <> ? LIMIT 1"
    : "SELECT id FROM sti_g01_pedidos WHERE codigo_pedido = ? LIMIT 1";
  const params = excluirId ? [codigo_pedido, excluirId] : [codigo_pedido];
  const [filas] = await pool.execute(sql, params);
  return filas.length > 0;
};

/**
 * Calcula los detalles validando que cada producto exista y este activo.
 * Usa el precio oficial de sti_g01_productos para garantizar coherencia del total.
 */
const prepararDetalles = async (conn, detalles) => {
  const itemsProcesados = [];
  let total = 0;

  for (const item of detalles) {
    const productoId = Number(item.producto_id);
    const cantidad = Number(item.cantidad);

    const [prodRows] = await conn.execute(
      "SELECT id, nombre, precio FROM sti_g01_productos WHERE id = ? AND activo = 1 LIMIT 1",
      [productoId]
    );

    if (!prodRows[0]) {
      const error = new Error(`El producto con id ${productoId} no existe o esta inactivo.`);
      error.status = 400;
      throw error;
    }

    const precioUnitario = Number(prodRows[0].precio);
    const subtotal = Number((precioUnitario * cantidad).toFixed(2));
    total = Number((total + subtotal).toFixed(2));

    itemsProcesados.push({
      producto_id: productoId,
      cantidad,
      precio_unitario: precioUnitario,
      subtotal
    });
  }

  return { itemsProcesados, total };
};

const crear = async ({ codigo_pedido, cliente_id, tipo_atencion, mesa_o_direccion, estado = "PENDIENTE", detalles }) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { itemsProcesados, total } = await prepararDetalles(conn, detalles);

    const [resultado] = await conn.execute(
      `INSERT INTO sti_g01_pedidos
         (codigo_pedido, cliente_id, tipo_atencion, mesa_o_direccion, total, estado)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [codigo_pedido, Number(cliente_id), tipo_atencion, mesa_o_direccion, total, estado]
    );

    const pedidoId = resultado.insertId;

    for (const item of itemsProcesados) {
      await conn.execute(
        `INSERT INTO sti_g01_detalle_pedidos
           (pedido_id, producto_id, cantidad, precio_unitario, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [pedidoId, item.producto_id, item.cantidad, item.precio_unitario, item.subtotal]
      );
    }

    await conn.commit();
    return obtenerPorId(pedidoId);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

const actualizarCompleto = async (
  id,
  { codigo_pedido, cliente_id, tipo_atencion, mesa_o_direccion, estado, detalles }
) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const { itemsProcesados, total } = await prepararDetalles(conn, detalles);

    const [resultado] = await conn.execute(
      `UPDATE sti_g01_pedidos
       SET codigo_pedido = ?, cliente_id = ?, tipo_atencion = ?, mesa_o_direccion = ?, total = ?, estado = ?
       WHERE id = ? AND activo = 1`,
      [codigo_pedido, Number(cliente_id), tipo_atencion, mesa_o_direccion, total, estado, id]
    );

    if (resultado.affectedRows === 0) {
      await conn.rollback();
      return null;
    }

    await conn.execute("DELETE FROM sti_g01_detalle_pedidos WHERE pedido_id = ?", [id]);

    for (const item of itemsProcesados) {
      await conn.execute(
        `INSERT INTO sti_g01_detalle_pedidos
           (pedido_id, producto_id, cantidad, precio_unitario, subtotal)
         VALUES (?, ?, ?, ?, ?)`,
        [id, item.producto_id, item.cantidad, item.precio_unitario, item.subtotal]
      );
    }

    await conn.commit();
    return obtenerPorId(id);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

const actualizarParcial = async (id, campos) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const permitidos = ["codigo_pedido", "cliente_id", "tipo_atencion", "mesa_o_direccion", "estado"];
    const sets = [];
    const valores = [];

    for (const campo of permitidos) {
      if (Object.prototype.hasOwnProperty.call(campos, campo)) {
        sets.push(`${campo} = ?`);
        valores.push(campo === "cliente_id" ? Number(campos[campo]) : campos[campo]);
      }
    }

    let itemsProcesados = null;
    if (Array.isArray(campos.detalles)) {
      const resultadoDetalles = await prepararDetalles(conn, campos.detalles);
      itemsProcesados = resultadoDetalles.itemsProcesados;
      sets.push("total = ?");
      valores.push(resultadoDetalles.total);
    }

    if (sets.length > 0) {
      valores.push(id);
      const [resultado] = await conn.execute(
        `UPDATE sti_g01_pedidos SET ${sets.join(", ")} WHERE id = ? AND activo = 1`,
        valores
      );

      if (resultado.affectedRows === 0) {
        await conn.rollback();
        return null;
      }
    }

    if (itemsProcesados) {
      await conn.execute("DELETE FROM sti_g01_detalle_pedidos WHERE pedido_id = ?", [id]);
      for (const item of itemsProcesados) {
        await conn.execute(
          `INSERT INTO sti_g01_detalle_pedidos
             (pedido_id, producto_id, cantidad, precio_unitario, subtotal)
           VALUES (?, ?, ?, ?, ?)`,
          [id, item.producto_id, item.cantidad, item.precio_unitario, item.subtotal]
        );
      }
    }

    await conn.commit();
    return obtenerPorId(id);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};

const eliminarLogico = async (id) => {
  const [resultado] = await pool.execute(
    "UPDATE sti_g01_pedidos SET activo = 0 WHERE id = ? AND activo = 1",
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
