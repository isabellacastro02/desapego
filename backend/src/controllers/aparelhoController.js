
const mongoose = require("mongoose");
const Anuncio = require("../models/Aparelho");
const fs = require("fs");
const path = require("path");

function excluirArquivoFoto(foto) {
  if (!foto || typeof foto !== "string") return;

  const nomeArquivo = path.basename(foto);

  if (foto.startsWith("/uploads/")) {
    const caminho = path.join(__dirname, "../../uploads", nomeArquivo);

    if (fs.existsSync(caminho)) {
      fs.unlink(caminho, (erro) => {
        if (erro) console.error("Erro ao excluir foto:", erro.message);
      });
    }
  }
}

function caminhoFoto(req) {
  return req.file ? `/uploads/${req.file.filename}` : null;
}

// Verificar API
exports.healthCheck = (req, res) => {
  return res.status(200).json({
    sucesso: true,
    mensagem: "API de Desapegos funcionando com sucesso!",
    versao: "1.0.0",
    timestamp: new Date().toISOString(),
    banco: mongoose.connection.readyState === 1
      ? "conectado"
      : "desconectado",
  });
};

// Listar anúncios
exports.listar = async (req, res, next) => {
  try {
    const anuncios = await Anuncio.find({
      nome: { $exists: true },
    }).sort({ createdAt: -1 });

    return res.status(200).json(anuncios);
  } catch (error) {
    return next(error);
  }
};

// Buscar anúncio
exports.buscarPorId = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        sucesso: false,
        mensagem: "ID do anúncio inválido.",
      });
    }

    const anuncio = await Anuncio.findOne({
      _id: id,
      nome: { $exists: true },
    });

    if (!anuncio) {
      return res.status(404).json({
        sucesso: false,
        mensagem: "Anúncio não encontrado.",
      });
    }

    return res.status(200).json(anuncio);
  } catch (error) {
    return next(error);
  }
};

// Cadastrar anúncio
exports.criar = async (req, res, next) => {
  try {
    const {
      nome,
      categoria,
      tamanho,
      estado,
      descricao,
      preco,
      whatsapp,
    } = req.body;

    if (!nome || nome.trim().length < 2) {
      return res.status(400).json({
        sucesso: false,
        mensagem: "Informe o nome do produto.",
      });
    }

    if (!categoria || !tamanho || !estado || !descricao) {
      return res.status(400).json({
        sucesso: false,
        mensagem: "Preencha todos os campos obrigatórios.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        sucesso: false,
        mensagem: "Selecione uma foto para o produto.",
      });
    }

    const precoNumerico = Number(preco);

    if (!Number.isFinite(precoNumerico) || precoNumerico <= 0) {
      excluirArquivoFoto(caminhoFoto(req));

      return res.status(400).json({
        sucesso: false,
        mensagem: "Informe um preço válido.",
      });
    }

    const numeroWhatsApp = String(whatsapp || "").replace(/\D/g, "");

    if (numeroWhatsApp.length < 10 || numeroWhatsApp.length > 13) {
      excluirArquivoFoto(caminhoFoto(req));

      return res.status(400).json({
        sucesso: false,
        mensagem: "Informe um número de WhatsApp válido.",
      });
    }

    const novoAnuncio = new Anuncio({
      nome: nome.trim(),
      categoria: categoria.trim(),
      tamanho: tamanho.trim(),
      estado,
      descricao: descricao.trim(),
      preco: precoNumerico,
      foto: caminhoFoto(req),
      whatsapp: numeroWhatsApp,
    });

    const anuncioSalvo = await novoAnuncio.save();

    return res.status(201).json({
      sucesso: true,
      mensagem: "Anúncio publicado com sucesso!",
      dados: anuncioSalvo,
    });
  } catch (error) {
    if (req.file) excluirArquivoFoto(caminhoFoto(req));

    if (error.name === "ValidationError") {
      const primeiroErro =
        Object.values(error.errors)[0]?.message || "Dados inválidos.";

      return res.status(400).json({
        sucesso: false,
        mensagem: primeiroErro,
      });
    }

    return next(error);
  }
};

// Atualizar anúncio
exports.atualizar = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      if (req.file) excluirArquivoFoto(caminhoFoto(req));

      return res.status(400).json({
        sucesso: false,
        mensagem: "ID do anúncio inválido.",
      });
    }

    const anuncio = await Anuncio.findOne({
      _id: id,
      nome: { $exists: true },
    });

    if (!anuncio) {
      if (req.file) excluirArquivoFoto(caminhoFoto(req));

      return res.status(404).json({
        sucesso: false,
        mensagem: "Anúncio não encontrado.",
      });
    }

    const camposPermitidos = [
      "nome",
      "categoria",
      "tamanho",
      "estado",
      "descricao",
      "preco",
      "whatsapp",
    ];

    camposPermitidos.forEach((campo) => {
      if (req.body[campo] !== undefined) {
        anuncio[campo] = req.body[campo];
      }
    });

    if (req.file) {
      anuncio.foto = caminhoFoto(req);
    }

    if (!anuncio.nome || anuncio.nome.trim().length < 2) {
      if (req.file) excluirArquivoFoto(caminhoFoto(req));

      return res.status(400).json({
        sucesso: false,
        mensagem: "O nome deve ter pelo menos 2 caracteres.",
      });
    }

    anuncio.nome = anuncio.nome.trim();

    if (req.body.preco !== undefined) {
      anuncio.preco = Number(req.body.preco);
    }

    if (!Number.isFinite(anuncio.preco) || anuncio.preco <= 0) {
      if (req.file) excluirArquivoFoto(caminhoFoto(req));

      return res.status(400).json({
        sucesso: false,
        mensagem: "Informe um preço válido.",
      });
    }

    if (req.body.whatsapp !== undefined) {
      anuncio.whatsapp = String(req.body.whatsapp).replace(/\D/g, "");
    }

    if (
      !anuncio.whatsapp ||
      anuncio.whatsapp.length < 10 ||
      anuncio.whatsapp.length > 13
    ) {
      if (req.file) excluirArquivoFoto(caminhoFoto(req));

      return res.status(400).json({
        sucesso: false,
        mensagem: "Informe um número de WhatsApp válido.",
      });
    }

    const fotoAntiga = anuncio.foto;

    const anuncioAtualizado = await anuncio.save();

    if (req.file && fotoAntiga !== anuncioAtualizado.foto) {
      excluirArquivoFoto(fotoAntiga);
    }

    return res.status(200).json({
      sucesso: true,
      mensagem: "Anúncio atualizado com sucesso!",
      dados: anuncioAtualizado,
    });
  } catch (error) {
    if (req.file) excluirArquivoFoto(caminhoFoto(req));

    if (error.name === "ValidationError") {
      const primeiroErro =
        Object.values(error.errors)[0]?.message || "Dados inválidos.";

      return res.status(400).json({
        sucesso: false,
        mensagem: primeiroErro,
      });
    }

    return next(error);
  }
};

// Excluir anúncio
exports.excluir = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        sucesso: false,
        mensagem: "ID do anúncio inválido.",
      });
    }

    const anuncioRemovido = await Anuncio.findOneAndDelete({
      _id: id,
      nome: { $exists: true },
    });

    if (!anuncioRemovido) {
      return res.status(404).json({
        sucesso: false,
        mensagem: "Anúncio não encontrado.",
      });
    }

    excluirArquivoFoto(anuncioRemovido.foto);

    return res.status(200).json({
      sucesso: true,
      mensagem: "Anúncio removido com sucesso!",
    });
  } catch (error) {
    return next(error);
  }
};
