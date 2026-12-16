
const mongoose = require("mongoose");

const anuncioSchema = new mongoose.Schema({
  nome: { type: String, required: true },
  categoria: { type: String, required: true },
  tamanho: { type: String, required: true },
  estado: { type: String, required: true },
  descricao: { type: String, required: true },
  preco: { type: Number, required: true, min: 0 },
  foto: { type: String, required: true },
  whatsapp: { type: String, required: true }
}, { timestamps: true });

// Mantém o nome da coleção existente no MongoDB.
module.exports = mongoose.model("Aparelho", anuncioSchema, "aparelhos");
