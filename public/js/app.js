const API_BASE = "./api/v1";

const state = {
  usuario: null,
  paginas: {
    pedidos: 1,
    productos: 1,
    clientes: 1,
    proveedores: 1
  },
  catalogos: {
    categorias: [],
    proveedores: [],
    clientes: [],
    productos: []
  }
};

// ============================================================================
// UTILIDADES DE AUTENTICACION Y FETCH CON TOKEN DINAMICO (sessionStorage)
// ============================================================================
const getToken = () => sessionStorage.getItem("token");
const esAdmin = () => state.usuario && state.usuario.rol === "ADMIN";

function mostrarEstado(status, mensaje, esOk = true) {
  const bar = document.getElementById("api-status-bar");
  const codeEl = document.getElementById("api-status-code");
  const msgEl = document.getElementById("api-status-msg");
  bar.classList.remove("hidden", "ok", "error");
  bar.classList.add(esOk ? "ok" : "error");
  codeEl.textContent = `HTTP ${status}`;
  msgEl.textContent = mensaje;
}

function mostrarLogin(mensajeError = "") {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("usuario");
  state.usuario = null;
  document.getElementById("app-view").classList.add("hidden");
  document.getElementById("login-view").classList.remove("hidden");

  const alertEl = document.getElementById("login-alert");
  if (mensajeError) {
    alertEl.textContent = mensajeError;
    alertEl.className = "alert error";
  } else {
    alertEl.className = "alert hidden";
  }
}

async function apiFetch(ruta, opciones = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...(opciones.headers || {})
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const respuesta = await fetch(`${API_BASE}${ruta}`, {
    ...opciones,
    headers
  });

  const data = await respuesta.json().catch(() => ({}));

  if (respuesta.status === 401 && ruta !== "/auth/login") {
    mostrarLogin("Tu sesión venció o el token no es válido (HTTP 401). Vuelve a iniciar sesión.");
    return { status: 401, ok: false, data };
  }

  return { status: respuesta.status, ok: respuesta.ok, data };
}

function aplicarPermisosUI() {
  document.querySelectorAll("[data-admin-only='true']").forEach((el) => {
    if (esAdmin()) {
      el.classList.remove("hidden");
      el.disabled = false;
    } else {
      el.classList.add("hidden");
      el.disabled = true;
    }
  });
}

function cerrarForm(id) {
  document.getElementById(id).classList.add("hidden");
}

// ============================================================================
// CONSULTA POR ID (GET /api/v1/<recurso>/:id -> 200 o 404)
// ============================================================================
async function consultarPorId(recurso) {
  const input = document.getElementById(`${recurso}-id-input`);
  const box = document.getElementById(`${recurso}-id-result`);
  const id = input ? input.value.trim() : "";

  if (!id) {
    mostrarEstado(400, "Ingrese un ID numérico para consultar.", false);
    return;
  }

  const endpoint = `/api/v1/${recurso}/${encodeURIComponent(id)}`;
  const { status, ok, data } = await apiFetch(`/${recurso}/${encodeURIComponent(id)}`);
  if (status === 401) return;

  const mensaje = ok
    ? `Registro #${id} encontrado en ${endpoint}.`
    : data.mensaje || `No se encontró el registro #${id}.`;
  mostrarEstado(status, mensaje, ok);

  box.classList.remove("hidden", "ok", "error");
  box.classList.add(ok ? "ok" : "error");
  box.innerHTML = `
    <div class="id-result-header">
      <div>
        <span class="status-code">HTTP ${status}</span>
        <strong>GET ${endpoint}</strong> — ${mensaje}
      </div>
      <button type="button" class="btn btn-outline btn-sm" onclick="cerrarForm('${recurso}-id-result')">Cerrar</button>
    </div>
    <pre class="id-result-pre">${JSON.stringify(data, null, 2)}</pre>
  `;
}

// ============================================================================
// LOGIN Y SESION
// ============================================================================
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const usuario = document.getElementById("login-usuario").value.trim();
  const password = document.getElementById("login-password").value;

  const { status, ok, data } = await apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify({ usuario, password })
  });

  if (!ok) {
    mostrarLogin(`HTTP ${status}: ${data.mensaje || "No se pudo iniciar sesión."}`);
    return;
  }

  sessionStorage.setItem("token", data.token);
  sessionStorage.setItem("usuario", JSON.stringify(data.usuario));
  iniciarApp(data.usuario);
  mostrarEstado(status, data.mensaje || "Sesión iniciada correctamente.", true);
});

document.getElementById("btn-logout").addEventListener("click", () => {
  mostrarLogin();
});

async function iniciarApp(usuario) {
  state.usuario = usuario;
  document.getElementById("user-name").textContent = `${usuario.nombre_completo} (${usuario.usuario})`;
  document.getElementById("user-role").textContent = usuario.rol;
  document.getElementById("login-view").classList.add("hidden");
  document.getElementById("app-view").classList.remove("hidden");
  aplicarPermisosUI();

  await cargarTodosLosResumenes();
  await cargarPedidos(1);
}

// ============================================================================
// NAVEGACION POR PESTANAS
// ============================================================================
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", async () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    const destino = btn.dataset.tab;
    ["pedidos", "productos", "clientes", "proveedores"].forEach((t) => {
      document.getElementById(`tab-${t}`).classList.toggle("hidden", t !== destino);
    });

    if (destino === "pedidos") await cargarPedidos(state.paginas.pedidos);
    if (destino === "productos") await cargarProductos(state.paginas.productos);
    if (destino === "clientes") await cargarClientes(state.paginas.clientes);
    if (destino === "proveedores") await cargarProveedores(state.paginas.proveedores);
  });
});

// ============================================================================
// CARGA DE LISTADOS CORTOS (/resumen) PARA SELECTS Y LLAVES FORANEAS
// ============================================================================
async function cargarTodosLosResumenes() {
  const [rCat, rProv, rCli, rProd, rPed] = await Promise.all([
    apiFetch("/categorias/resumen"),
    apiFetch("/proveedores/resumen"),
    apiFetch("/clientes/resumen"),
    apiFetch("/productos/resumen"),
    apiFetch("/pedidos/resumen")
  ]);

  if (rCat.ok) state.catalogos.categorias = rCat.data.datos || [];
  if (rProv.ok) state.catalogos.proveedores = rProv.data.datos || [];
  if (rCli.ok) state.catalogos.clientes = rCli.data.datos || [];
  if (rProd.ok) state.catalogos.productos = rProd.data.datos || [];

  llenarSelect("pedidos-resumen-select", rPed.ok ? rPed.data.datos : [], (i) => `${i.codigo_pedido} — ${i.estado} (S/ ${Number(i.total).toFixed(2)})`);
  llenarSelect("productos-resumen-select", state.catalogos.productos, (i) => `${i.codigo} — ${i.nombre} (S/ ${Number(i.precio).toFixed(2)})`);
  llenarSelect("clientes-resumen-select", state.catalogos.clientes, (i) => `${i.documento} — ${i.nombres}`);
  llenarSelect("proveedores-resumen-select", state.catalogos.proveedores, (i) => `${i.ruc} — ${i.razon_social}`);

  // Selects de llaves foraneas en formularios
  llenarSelect("producto-categoria", state.catalogos.categorias, (i) => `${i.codigo} - ${i.nombre}`);
  llenarSelect("producto-proveedor", state.catalogos.proveedores, (i) => `${i.ruc} - ${i.razon_social}`);
  llenarSelect("pedido-cliente", state.catalogos.clientes, (i) => `${i.documento} - ${i.nombres}`);
}

function llenarSelect(selectId, lista, textoFn) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  sel.innerHTML = lista.map((item) => `<option value="${item.id}">${textoFn(item)}</option>`).join("");
}

// ============================================================================
// 1. PEDIDOS (GET, /resumen, GET/:id, POST, PUT, PATCH, DELETE)
// ============================================================================
async function cargarPedidos(pagina = 1) {
  state.paginas.pedidos = pagina;
  const buscar = encodeURIComponent(document.getElementById("pedidos-buscar").value.trim());
  const { status, ok, data } = await apiFetch(`/pedidos?buscar=${buscar}&pagina=${pagina}&limite=5`);
  if (!ok) return mostrarEstado(status, data.mensaje || "Error al listar pedidos.", false);

  const tbody = document.getElementById("pedidos-tbody");
  tbody.innerHTML = data.datos
    .map(
      (p) => `
      <tr>
        <td>${p.id}</td>
        <td><strong>${p.codigo_pedido}</strong></td>
        <td>${p.cliente_nombre}</td>
        <td>${p.tipo_atencion}</td>
        <td>${p.mesa_o_direccion}</td>
        <td>S/ ${Number(p.total).toFixed(2)}</td>
        <td><span class="badge-estado ${p.estado}">${p.estado}</span></td>
        <td class="actions-cell">
          <button class="btn btn-outline btn-sm" onclick="verDetallePedido(${p.id})">Ver</button>
          <button class="btn btn-secondary btn-sm" onclick="patchEstadoPedido(${p.id}, '${p.estado}')">PATCH Estado</button>
          ${esAdmin() ? `<button class="btn btn-outline btn-sm" onclick="editarPedido(${p.id})">PUT Editar</button>` : ""}
          ${esAdmin() ? `<button class="btn btn-danger btn-sm" onclick="eliminarPedido(${p.id})">Eliminar</button>` : ""}
        </td>
      </tr>`
    )
    .join("");

  actualizarPaginacion("pedidos", data.paginacion, cargarPedidos);
}

async function verDetallePedido(id) {
  const { status, ok, data } = await apiFetch(`/pedidos/${id}`);
  if (!ok) return mostrarEstado(status, data.mensaje || "Error al consultar pedido.", false);

  const p = data.datos;
  const box = document.getElementById("pedido-detalle-view");
  document.getElementById("pedido-detalle-titulo").textContent = `Pedido ${p.codigo_pedido} — ${p.cliente_nombre} (Total: S/ ${Number(p.total).toFixed(2)})`;
  document.getElementById("pedido-detalle-contenido").innerHTML = `
    <p><strong>Atención:</strong> ${p.tipo_atencion} · <strong>Mesa/Dir:</strong> ${p.mesa_o_direccion} · <strong>Estado:</strong> ${p.estado}</p>
    <table style="margin-top:0.6rem">
      <thead><tr><th>Producto</th><th>Cantidad</th><th>P. Unitario</th><th>Subtotal</th></tr></thead>
      <tbody>
        ${p.detalles.map((d) => `<tr><td>${d.producto_codigo} - ${d.producto_nombre}</td><td>${d.cantidad}</td><td>S/ ${Number(d.precio_unitario).toFixed(2)}</td><td>S/ ${Number(d.subtotal).toFixed(2)}</td></tr>`).join("")}
      </tbody>
    </table>`;
  box.classList.remove("hidden");
  mostrarEstado(status, `Pedido ${p.codigo_pedido} consultado correctamente.`, true);
}

function agregarFilaDetalle(productoId = "", cantidad = 1) {
  const cont = document.getElementById("pedido-detalles-list");
  const row = document.createElement("div");
  row.className = "detalle-row";
  const opciones = state.catalogos.productos
    .map((pr) => `<option value="${pr.id}" ${Number(productoId) === pr.id ? "selected" : ""}>${pr.codigo} - ${pr.nombre} (S/ ${Number(pr.precio).toFixed(2)})</option>`)
    .join("");
  row.innerHTML = `
    <select class="det-prod">${opciones}</select>
    <input type="number" class="det-cant" min="1" value="${cantidad}" required />
    <button type="button" class="btn btn-danger btn-sm" onclick="this.parentElement.remove()">Quitar</button>`;
  cont.appendChild(row);
}

function abrirFormPedido() {
  document.getElementById("pedido-form").reset();
  document.getElementById("pedido-id").value = "";
  document.getElementById("pedido-form-title").textContent = "Registrar Nuevo Pedido (POST)";
  document.getElementById("pedido-detalles-list").innerHTML = "";
  agregarFilaDetalle();
  document.getElementById("pedido-form").classList.remove("hidden");
}

async function editarPedido(id) {
  const { status, ok, data } = await apiFetch(`/pedidos/${id}`);
  if (!ok) return mostrarEstado(status, data.mensaje, false);
  const p = data.datos;
  document.getElementById("pedido-id").value = p.id;
  document.getElementById("pedido-codigo").value = p.codigo_pedido;
  document.getElementById("pedido-cliente").value = p.cliente_id;
  document.getElementById("pedido-tipo").value = p.tipo_atencion;
  document.getElementById("pedido-mesa").value = p.mesa_o_direccion;
  document.getElementById("pedido-estado").value = p.estado;
  document.getElementById("pedido-form-title").textContent = `Editar Pedido #${p.id} (PUT completo)`;
  document.getElementById("pedido-detalles-list").innerHTML = "";
  p.detalles.forEach((d) => agregarFilaDetalle(d.producto_id, d.cantidad));
  document.getElementById("pedido-form").classList.remove("hidden");
}

document.getElementById("pedido-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("pedido-id").value;
  const detalles = Array.from(document.querySelectorAll("#pedido-detalles-list .detalle-row")).map((row) => ({
    producto_id: Number(row.querySelector(".det-prod").value),
    cantidad: Number(row.querySelector(".det-cant").value)
  }));

  const payload = {
    codigo_pedido: document.getElementById("pedido-codigo").value.trim(),
    cliente_id: Number(document.getElementById("pedido-cliente").value),
    tipo_atencion: document.getElementById("pedido-tipo").value,
    mesa_o_direccion: document.getElementById("pedido-mesa").value.trim(),
    estado: document.getElementById("pedido-estado").value,
    detalles
  };

  const { status, ok, data } = await apiFetch(id ? `/pedidos/${id}` : "/pedidos", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(payload)
  });

  mostrarEstado(status, data.mensaje || (ok ? "Operación exitosa." : "Error."), ok);
  if (ok) {
    cerrarForm("pedido-form");
    await cargarTodosLosResumenes();
    await cargarPedidos(state.paginas.pedidos);
  }
});

async function patchEstadoPedido(id, estadoActual) {
  const nuevoEstado = prompt(
    "Nuevo estado del pedido (PENDIENTE, EN_PREPARACION, ENTREGADO, CANCELADO):",
    estadoActual
  );
  if (!nuevoEstado) return;
  const { status, ok, data } = await apiFetch(`/pedidos/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ estado: nuevoEstado.trim().toUpperCase() })
  });
  mostrarEstado(status, data.mensaje || "Actualizado.", ok);
  if (ok) {
    await cargarTodosLosResumenes();
    await cargarPedidos(state.paginas.pedidos);
  }
}

async function eliminarPedido(id) {
  if (!confirm(`¿Seguro que desea eliminar lógicamente el pedido #${id}?`)) return;
  const { status, ok, data } = await apiFetch(`/pedidos/${id}`, { method: "DELETE" });
  mostrarEstado(status, data.mensaje || "Eliminado.", ok);
  if (ok) {
    await cargarTodosLosResumenes();
    await cargarPedidos(state.paginas.pedidos);
  }
}

// ============================================================================
// 2. PRODUCTOS
// ============================================================================
async function cargarProductos(pagina = 1) {
  state.paginas.productos = pagina;
  const buscar = encodeURIComponent(document.getElementById("productos-buscar").value.trim());
  const { status, ok, data } = await apiFetch(`/productos?buscar=${buscar}&pagina=${pagina}&limite=5`);
  if (!ok) return mostrarEstado(status, data.mensaje || "Error al listar productos.", false);

  const tbody = document.getElementById("productos-tbody");
  tbody.innerHTML = data.datos
    .map(
      (p) => `
      <tr>
        <td>${p.id}</td>
        <td><strong>${p.codigo}</strong></td>
        <td>${p.nombre}</td>
        <td>${p.descripcion}</td>
        <td>${p.categoria_nombre}</td>
        <td>${p.proveedor_nombre}</td>
        <td>S/ ${Number(p.precio).toFixed(2)}</td>
        <td>${p.stock}</td>
        <td class="actions-cell">
          <button class="btn btn-secondary btn-sm" onclick="patchStockProducto(${p.id}, ${p.stock})">PATCH Stock</button>
          ${esAdmin() ? `<button class="btn btn-outline btn-sm" onclick="editarProducto(${p.id})">PUT Editar</button>` : ""}
          ${esAdmin() ? `<button class="btn btn-danger btn-sm" onclick="eliminarProducto(${p.id})">Eliminar</button>` : ""}
        </td>
      </tr>`
    )
    .join("");

  actualizarPaginacion("productos", data.paginacion, cargarProductos);
}

function abrirFormProducto() {
  document.getElementById("producto-form").reset();
  document.getElementById("producto-id").value = "";
  document.getElementById("producto-form-title").textContent = "Registrar Producto (POST)";
  document.getElementById("producto-form").classList.remove("hidden");
}

async function editarProducto(id) {
  const { status, ok, data } = await apiFetch(`/productos/${id}`);
  if (!ok) return mostrarEstado(status, data.mensaje, false);
  const p = data.datos;
  document.getElementById("producto-id").value = p.id;
  document.getElementById("producto-codigo").value = p.codigo;
  document.getElementById("producto-nombre").value = p.nombre;
  document.getElementById("producto-descripcion").value = p.descripcion;
  document.getElementById("producto-precio").value = p.precio;
  document.getElementById("producto-stock").value = p.stock;
  document.getElementById("producto-categoria").value = p.categoria_id;
  document.getElementById("producto-proveedor").value = p.proveedor_id;
  document.getElementById("producto-form-title").textContent = `Editar Producto #${p.id} (PUT completo)`;
  document.getElementById("producto-form").classList.remove("hidden");
}

document.getElementById("producto-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("producto-id").value;
  const payload = {
    codigo: document.getElementById("producto-codigo").value.trim(),
    nombre: document.getElementById("producto-nombre").value.trim(),
    descripcion: document.getElementById("producto-descripcion").value.trim(),
    precio: Number(document.getElementById("producto-precio").value),
    stock: Number(document.getElementById("producto-stock").value),
    categoria_id: Number(document.getElementById("producto-categoria").value),
    proveedor_id: Number(document.getElementById("producto-proveedor").value)
  };

  const { status, ok, data } = await apiFetch(id ? `/productos/${id}` : "/productos", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(payload)
  });

  mostrarEstado(status, data.mensaje || (ok ? "Operación exitosa." : "Error."), ok);
  if (ok) {
    cerrarForm("producto-form");
    await cargarTodosLosResumenes();
    await cargarProductos(state.paginas.productos);
  }
});

async function patchStockProducto(id, stockActual) {
  const nuevoStock = prompt("Nuevo stock del producto:", stockActual);
  if (nuevoStock === null) return;
  const { status, ok, data } = await apiFetch(`/productos/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ stock: Number(nuevoStock) })
  });
  mostrarEstado(status, data.mensaje || "Actualizado.", ok);
  if (ok) {
    await cargarTodosLosResumenes();
    await cargarProductos(state.paginas.productos);
  }
}

async function eliminarProducto(id) {
  if (!confirm(`¿Seguro que desea eliminar lógicamente el producto #${id}?`)) return;
  const { status, ok, data } = await apiFetch(`/productos/${id}`, { method: "DELETE" });
  mostrarEstado(status, data.mensaje || "Eliminado.", ok);
  if (ok) {
    await cargarTodosLosResumenes();
    await cargarProductos(state.paginas.productos);
  }
}

// ============================================================================
// 3. CLIENTES
// ============================================================================
async function cargarClientes(pagina = 1) {
  state.paginas.clientes = pagina;
  const buscar = encodeURIComponent(document.getElementById("clientes-buscar").value.trim());
  const { status, ok, data } = await apiFetch(`/clientes?buscar=${buscar}&pagina=${pagina}&limite=5`);
  if (!ok) return mostrarEstado(status, data.mensaje || "Error al listar clientes.", false);

  const tbody = document.getElementById("clientes-tbody");
  tbody.innerHTML = data.datos
    .map(
      (c) => `
      <tr>
        <td>${c.id}</td>
        <td><strong>${c.documento}</strong></td>
        <td>${c.nombres}</td>
        <td>${c.telefono}</td>
        <td>${c.correo || "—"}</td>
        <td>${c.direccion}</td>
        <td>${c.referencia}</td>
        <td>${c.puntos_fidelidad}</td>
        <td class="actions-cell">
          <button class="btn btn-secondary btn-sm" onclick="patchPuntosCliente(${c.id}, ${c.puntos_fidelidad})">PATCH Puntos</button>
          ${esAdmin() ? `<button class="btn btn-outline btn-sm" onclick="editarCliente(${c.id})">PUT Editar</button>` : ""}
          ${esAdmin() ? `<button class="btn btn-danger btn-sm" onclick="eliminarCliente(${c.id})">Eliminar</button>` : ""}
        </td>
      </tr>`
    )
    .join("");

  actualizarPaginacion("clientes", data.paginacion, cargarClientes);
}

function abrirFormCliente() {
  document.getElementById("cliente-form").reset();
  document.getElementById("cliente-id").value = "";
  document.getElementById("cliente-form-title").textContent = "Registrar Cliente (POST)";
  document.getElementById("cliente-form").classList.remove("hidden");
}

async function editarCliente(id) {
  const { status, ok, data } = await apiFetch(`/clientes/${id}`);
  if (!ok) return mostrarEstado(status, data.mensaje, false);
  const c = data.datos;
  document.getElementById("cliente-id").value = c.id;
  document.getElementById("cliente-documento").value = c.documento;
  document.getElementById("cliente-nombres").value = c.nombres;
  document.getElementById("cliente-telefono").value = c.telefono;
  document.getElementById("cliente-correo").value = c.correo || "";
  document.getElementById("cliente-direccion").value = c.direccion;
  document.getElementById("cliente-referencia").value = c.referencia;
  document.getElementById("cliente-puntos").value = c.puntos_fidelidad;
  document.getElementById("cliente-form-title").textContent = `Editar Cliente #${c.id} (PUT completo)`;
  document.getElementById("cliente-form").classList.remove("hidden");
}

document.getElementById("cliente-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("cliente-id").value;
  const payload = {
    documento: document.getElementById("cliente-documento").value.trim(),
    nombres: document.getElementById("cliente-nombres").value.trim(),
    telefono: document.getElementById("cliente-telefono").value.trim(),
    correo: document.getElementById("cliente-correo").value.trim() || null,
    direccion: document.getElementById("cliente-direccion").value.trim(),
    referencia: document.getElementById("cliente-referencia").value.trim(),
    puntos_fidelidad: Number(document.getElementById("cliente-puntos").value) || 0
  };

  const { status, ok, data } = await apiFetch(id ? `/clientes/${id}` : "/clientes", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(payload)
  });

  mostrarEstado(status, data.mensaje || (ok ? "Operación exitosa." : "Error."), ok);
  if (ok) {
    cerrarForm("cliente-form");
    await cargarTodosLosResumenes();
    await cargarClientes(state.paginas.clientes);
  }
});

async function patchPuntosCliente(id, puntosActuales) {
  const nuevosPuntos = prompt("Nuevos puntos de fidelidad del cliente:", puntosActuales);
  if (nuevosPuntos === null) return;
  const { status, ok, data } = await apiFetch(`/clientes/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ puntos_fidelidad: Number(nuevosPuntos) })
  });
  mostrarEstado(status, data.mensaje || "Actualizado.", ok);
  if (ok) await cargarClientes(state.paginas.clientes);
}

async function eliminarCliente(id) {
  if (!confirm(`¿Seguro que desea eliminar lógicamente el cliente #${id}?`)) return;
  const { status, ok, data } = await apiFetch(`/clientes/${id}`, { method: "DELETE" });
  mostrarEstado(status, data.mensaje || "Eliminado.", ok);
  if (ok) {
    await cargarTodosLosResumenes();
    await cargarClientes(state.paginas.clientes);
  }
}

// ============================================================================
// 4. PROVEEDORES
// ============================================================================
async function cargarProveedores(pagina = 1) {
  state.paginas.proveedores = pagina;
  const buscar = encodeURIComponent(document.getElementById("proveedores-buscar").value.trim());
  const { status, ok, data } = await apiFetch(`/proveedores?buscar=${buscar}&pagina=${pagina}&limite=5`);
  if (!ok) return mostrarEstado(status, data.mensaje || "Error al listar proveedores.", false);

  const tbody = document.getElementById("proveedores-tbody");
  tbody.innerHTML = data.datos
    .map(
      (p) => `
      <tr>
        <td>${p.id}</td>
        <td><strong>${p.ruc}</strong></td>
        <td>${p.razon_social}</td>
        <td>${p.contacto}</td>
        <td>${p.telefono}</td>
        <td>${p.correo || "—"}</td>
        <td>${p.rubro}</td>
        <td>${p.direccion}</td>
        <td class="actions-cell">
          <button class="btn btn-secondary btn-sm" onclick="patchTelefonoProveedor(${p.id}, '${p.telefono}')">PATCH Teléfono</button>
          ${esAdmin() ? `<button class="btn btn-outline btn-sm" onclick="editarProveedor(${p.id})">PUT Editar</button>` : ""}
          ${esAdmin() ? `<button class="btn btn-danger btn-sm" onclick="eliminarProveedor(${p.id})">Eliminar</button>` : ""}
        </td>
      </tr>`
    )
    .join("");

  actualizarPaginacion("proveedores", data.paginacion, cargarProveedores);
}

function abrirFormProveedor() {
  document.getElementById("proveedor-form").reset();
  document.getElementById("proveedor-id").value = "";
  document.getElementById("proveedor-form-title").textContent = "Registrar Proveedor (POST)";
  document.getElementById("proveedor-form").classList.remove("hidden");
}

async function editarProveedor(id) {
  const { status, ok, data } = await apiFetch(`/proveedores/${id}`);
  if (!ok) return mostrarEstado(status, data.mensaje, false);
  const p = data.datos;
  document.getElementById("proveedor-id").value = p.id;
  document.getElementById("proveedor-ruc").value = p.ruc;
  document.getElementById("proveedor-razon").value = p.razon_social;
  document.getElementById("proveedor-contacto").value = p.contacto;
  document.getElementById("proveedor-telefono").value = p.telefono;
  document.getElementById("proveedor-correo").value = p.correo || "";
  document.getElementById("proveedor-rubro").value = p.rubro;
  document.getElementById("proveedor-direccion").value = p.direccion;
  document.getElementById("proveedor-form-title").textContent = `Editar Proveedor #${p.id} (PUT completo)`;
  document.getElementById("proveedor-form").classList.remove("hidden");
}

document.getElementById("proveedor-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("proveedor-id").value;
  const payload = {
    ruc: document.getElementById("proveedor-ruc").value.trim(),
    razon_social: document.getElementById("proveedor-razon").value.trim(),
    contacto: document.getElementById("proveedor-contacto").value.trim(),
    telefono: document.getElementById("proveedor-telefono").value.trim(),
    correo: document.getElementById("proveedor-correo").value.trim() || null,
    rubro: document.getElementById("proveedor-rubro").value.trim(),
    direccion: document.getElementById("proveedor-direccion").value.trim()
  };

  const { status, ok, data } = await apiFetch(id ? `/proveedores/${id}` : "/proveedores", {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(payload)
  });

  mostrarEstado(status, data.mensaje || (ok ? "Operación exitosa." : "Error."), ok);
  if (ok) {
    cerrarForm("proveedor-form");
    await cargarTodosLosResumenes();
    await cargarProveedores(state.paginas.proveedores);
  }
});

async function patchTelefonoProveedor(id, telActual) {
  const nuevoTel = prompt("Nuevo teléfono del proveedor:", telActual);
  if (!nuevoTel) return;
  const { status, ok, data } = await apiFetch(`/proveedores/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ telefono: nuevoTel.trim() })
  });
  mostrarEstado(status, data.mensaje || "Actualizado.", ok);
  if (ok) await cargarProveedores(state.paginas.proveedores);
}

async function eliminarProveedor(id) {
  if (!confirm(`¿Seguro que desea eliminar lógicamente el proveedor #${id}?`)) return;
  const { status, ok, data } = await apiFetch(`/proveedores/${id}`, { method: "DELETE" });
  mostrarEstado(status, data.mensaje || "Eliminado.", ok);
  if (ok) {
    await cargarTodosLosResumenes();
    await cargarProveedores(state.paginas.proveedores);
  }
}

// ============================================================================
// PAGINACION GENERICA E INICIO AUTOMATICO SI HAY SESION EN sessionStorage
// ============================================================================
function actualizarPaginacion(prefijo, pag, cargarFn) {
  document.getElementById(`${prefijo}-page-info`).textContent =
    `Página ${pag.pagina} de ${pag.totalPaginas} (${pag.total} registros activos)`;
  const prevBtn = document.getElementById(`${prefijo}-prev`);
  const nextBtn = document.getElementById(`${prefijo}-next`);
  prevBtn.disabled = pag.pagina <= 1;
  nextBtn.disabled = pag.pagina >= pag.totalPaginas;
  prevBtn.onclick = () => cargarFn(pag.pagina - 1);
  nextBtn.onclick = () => cargarFn(pag.pagina + 1);
}

window.addEventListener("DOMContentLoaded", () => {
  const token = getToken();
  const usuarioGuardado = sessionStorage.getItem("usuario");
  if (token && usuarioGuardado) {
    iniciarApp(JSON.parse(usuarioGuardado));
  }
});
