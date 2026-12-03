const express = require("express");
const fs = require("node:fs");
const path = require("node:path");
const YAML = require("yaml");
const swaggerUi = require("swagger-ui-express");

const router = express.Router();
const archivoOpenApi = path.join(__dirname, "..", "docs", "openapi.yaml");

// Se lee dinamicamente en cada solicitud para reflejar cambios al instante
router.get("/openapi.json", (req, res, next) => {
  try {
    const contenido = fs.readFileSync(archivoOpenApi, "utf8");
    const documento = YAML.parse(contenido);
    return res.json(documento);
  } catch (error) {
    return next(error);
  }
});

router.use("/", swaggerUi.serve);
router.get(
  "/",
  swaggerUi.setup(null, {
    customSiteTitle: "API Polleria El Imperio - Documentacion Swagger",
    swaggerOptions: {
      url: "./openapi.json",
      persistAuthorization: true
    }
  })
);

module.exports = router;
