const CategoriaModel = require("../models/categoria.model");

const resumen = async (req, res, next) => {
  try {
    const datos = await CategoriaModel.listarResumen();
    return res.status(200).json({
      ok: true,
      datos
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  resumen
};
