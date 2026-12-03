require("dotenv").config();
const app = require("./app");

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`API Polleria El Imperio ejecutandose en http://localhost:${PORT}`);
  console.log(`Pagina de pruebas: http://localhost:${PORT}/`);
  console.log(`Documentacion Swagger: http://localhost:${PORT}/api-docs`);
});
