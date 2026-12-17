
const mongoose = require("mongoose");
const Anuncio = require("../models/Aparelho");
const Foto = require("../models/Foto");

async function salvarFoto(arquivo) {
  const foto = await Foto.create({
    dados: arquivo.buffer,
    tipo: arquivo.mimetype,
  });

  return `/api/fotos/${foto._id}`;
}

async function excluirFoto(foto) {
  if (!foto || !foto.startsWith("/api/fotos/")) return;

  try {
    await Foto.findByIdAndDelete(foto.split("/").pop());
  } catch (erro) {
    console.error("Erro ao excluir foto:", erro.message);
  }
}

// Mostrar a foto
exports.foto = async (req, res, next) => {
  try {
    const { id } = req.params;
    const foto = mongoose.isValidObjectId(id) ? await Foto.findById(id) : null;

    if (!foto) {
      return res.status(404).json({
        sucesso: false,
        mensagem: "Foto não encontrada.",
      });
    }

    res.set("Content-Type", foto.tipo);
    res.set("Cache-Control", "public, max-age=86400");
    return res.send(foto.dados);
  } catch (error) {
    return next(error);
  }
};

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
  let fotoNova = null;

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
      return res.status(400).json({
        sucesso: false,
        mensagem: "Informe um preço válido.",
      });
    }

    const numeroWhatsApp = String(whatsapp || "").replace(/\D/g, "");

    if (numeroWhatsApp.length < 10 || numeroWhatsApp.length > 13) {
      return res.status(400).json({
        sucesso: false,
        mensagem: "Informe um número de WhatsApp válido.",
      });
    }

    fotoNova = await salvarFoto(req.file);

    const novoAnuncio = new Anuncio({
      nome: nome.trim(),
      categoria: categoria.trim(),
      tamanho: tamanho.trim(),
      estado,
      descricao: descricao.trim(),
      preco: precoNumerico,
      foto: fotoNova,
      whatsapp: numeroWhatsApp,
    });

    const anuncioSalvo = await novoAnuncio.save();

    return res.status(201).json({
      sucesso: true,
      mensagem: "Anúncio publicado com sucesso!",
      dados: anuncioSalvo,
    });
  } catch (error) {
    await excluirFoto(fotoNova);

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
  let fotoNova = null;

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

    if (!anuncio.nome || anuncio.nome.trim().length < 2) {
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
      return res.status(400).json({
        sucesso: false,
        mensagem: "Informe um número de WhatsApp válido.",
      });
    }

    const fotoAntiga = anuncio.foto;

    if (req.file) {
      fotoNova = await salvarFoto(req.file);
      anuncio.foto = fotoNova;
    }

    const anuncioAtualizado = await anuncio.save();

    if (fotoNova) {
      await excluirFoto(fotoAntiga);
    }

    return res.status(200).json({
      sucesso: true,
      mensagem: "Anúncio atualizado com sucesso!",
      dados: anuncioAtualizado,
    });
  } catch (error) {
    await excluirFoto(fotoNova);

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

    await excluirFoto(anuncioRemovido.foto);

    return res.status(200).json({
      sucesso: true,
      mensagem: "Anúncio removido com sucesso!",
    });
  } catch (error) {
    return next(error);
  }
};
