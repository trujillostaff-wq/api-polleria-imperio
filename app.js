const express = require("express");
const cors = require("cors");
const path = require("node:path");

const authRoutes = require("./routes/auth.routes");
const categoriasRoutes = require("./routes/categorias.routes");
const proveedoresRoutes = require("./routes/proveedores.routes");
const clientesRoutes = require("./routes/clientes.routes");
const productosRoutes = require("./routes/productos.routes");
const pedidosRoutes = require("./routes/pedidos.routes");
const docsRoutes = require("./routes/docs.routes");
const { noEncontrado, manejadorErrores } = require("./middlewares/error.middleware");

const app = express();

// Configuracion de CORS
const corsOrigin = process.env.CORS_ORIGIN || "*";
app.use(
  cors({
    origin: corsOrigin === "*" ? true : corsOrigin.split(",").map((o) => o.trim())
  })
);

// Parseo de JSON
app.use(express.json());

// Router principal con soporte opcional para BASE_PATH (util para cPanel Caso B)
const rutas = express.Router();

// Pagina web de pruebas estatica en public/
rutas.use(express.static(path.join(__dirname, "public")));

// Salud de la API
rutas.get("/api/v1/salud", (req, res) => {
  res.status(200).json({
    ok: true,
    sistema: "API REST Polleria El Imperio",
    grupo: "G01",
    version: "1.0.0"
  });
});

// Rutas de autenticacion
rutas.use("/api/v1/auth", authRoutes);

// Tabla auxiliar (select de categorias en productos)
rutas.use("/api/v1/categorias", categoriasRoutes);

// Los 4 recursos principales (7 endpoints cada uno = 28 endpoints)
rutas.use("/api/v1/pedidos", pedidosRoutes);
rutas.use("/api/v1/productos", productosRoutes);
rutas.use("/api/v1/clientes", clientesRoutes);
rutas.use("/api/v1/proveedores", proveedoresRoutes);

// Documentacion Swagger / OpenAPI
rutas.use("/api-docs", docsRoutes);

const basePath = process.env.BASE_PATH ? process.env.BASE_PATH.replace(/\/+$/, "") : "";
app.use(basePath || "/", rutas);

// Manejo de 404 y errores globales
app.use(noEncontrado);
app.use(manejadorErrores);

module.exports = app;
