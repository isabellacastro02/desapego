const mongoose = require("mongoose");

// Fotos guardadas no próprio MongoDB (a Vercel não permite gravar em disco)
const fotoSchema = new mongoose.Schema({
  dados: { type: Buffer, required: true },
  tipo: { type: String, required: true }
});

module.exports = mongoose.model("Foto", fotoSchema, "fotos");
