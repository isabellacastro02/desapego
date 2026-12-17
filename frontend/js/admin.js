
const API = "/api/aparelhos";

let token = sessionStorage.getItem("tokenAdmin");
let fotoTemporaria = null;

const telaLogin = document.getElementById("tela-login");
const painel = document.getElementById("painel");
const lista = document.getElementById("lista-anuncios");

const formAnuncio = document.getElementById("form-anuncio");
const fotoInput = document.getElementById("foto");
const previewFoto = document.getElementById("preview-foto");

// ABRIR PAINEL
function mostrarPainel() {
  telaLogin.hidden = true;
  painel.hidden = false;
  carregarAnuncios();
}

// SAIR
function sair() {
  sessionStorage.removeItem("tokenAdmin");
  token = null;
  telaLogin.hidden = false;
  painel.hidden = true;
}

// REQUISIÇÕES
async function requisicao(url, opcoes = {}) {
  const resposta = await fetch(url, {
    ...opcoes,
    headers: {
      ...(opcoes.headers || {}),
      Authorization: "Bearer " + token
    }
  });

  if (resposta.status === 401) {
    sair();
    throw new Error("Sua sessão expirou. Entre novamente.");
  }

  return resposta;
}

// LIMPAR PRÉVIA DA FOTO
function limparPreview() {
  if (fotoTemporaria) {
    URL.revokeObjectURL(fotoTemporaria);
    fotoTemporaria = null;
  }

  previewFoto.src = "";
  previewFoto.hidden = true;
}

// MOSTRAR PRÉVIA DA FOTO
function mostrarPreview(origem) {
  limparPreview();
  previewFoto.src = origem;
  previewFoto.hidden = false;
}

// SELECIONAR FOTO
fotoInput.addEventListener("change", () => {
  const arquivo = fotoInput.files[0];

  if (!arquivo) {
    return;
  }

  const tiposPermitidos = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!tiposPermitidos.includes(arquivo.type)) {
    alert("Selecione uma imagem JPG, PNG ou WEBP.");
    fotoInput.value = "";
    limparPreview();
    return;
  }

  if (arquivo.size > 4 * 1024 * 1024) {
    alert("A imagem deve ter no máximo 4 MB.");
    fotoInput.value = "";
    limparPreview();
    return;
  }

  mostrarPreview(URL.createObjectURL(arquivo));
  fotoTemporaria = previewFoto.src;
});

// LOGIN
document.getElementById("form-login").addEventListener("submit", async event => {
  event.preventDefault();

  const mensagem = document.getElementById("erro-login");
  mensagem.textContent = "";

  try {
    const resposta = await fetch("/api/admin/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        usuario: document.getElementById("usuario").value,
        senha: document.getElementById("senha").value
      })
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(dados.mensagem || "Erro ao entrar.");
    }

    token = dados.token;
    sessionStorage.setItem("tokenAdmin", token);

    event.target.reset();
    mostrarPainel();

  } catch (erro) {
    mensagem.textContent = erro.message;
  }
});

// LISTAR PRODUTOS
async function carregarAnuncios() {
  lista.textContent = "Carregando produtos...";

  try {
    const resposta = await requisicao(API);
    const anuncios = await resposta.json();

    if (!resposta.ok) {
      throw new Error(anuncios.mensagem || "Não foi possível carregar os produtos.");
    }

    if (!Array.isArray(anuncios)) {
      throw new Error("O servidor retornou um formato inesperado.");
    }

    lista.replaceChildren();

    document.getElementById("total-anuncios").textContent =
      anuncios.length + (anuncios.length === 1
        ? " produto cadastrado"
        : " produtos cadastrados");

    if (anuncios.length === 0) {
      lista.textContent = "Nenhum produto cadastrado ainda.";
      return;
    }

    anuncios.forEach(anuncio => {
      const card = document.createElement("article");
      card.className = "anuncio-card";

      const img = document.createElement("img");

      img.src = anuncio.foto || "https://placehold.co/400x400?text=Sem+foto";
      img.alt = anuncio.nome || "Produto";

      img.onerror = () => {
        img.src = "https://placehold.co/400x400?text=Sem+foto";
      };

      const info = document.createElement("div");
      info.className = "anuncio-info";

      const nome = document.createElement("h3");
      nome.textContent = anuncio.nome || "Produto sem nome";

      const detalhes = document.createElement("p");
      detalhes.textContent = [
        anuncio.categoria || "Sem categoria",
        anuncio.tamanho || "Sem tamanho",
        anuncio.estado || "Condição não informada"
      ].join(" • ");

      const preco = document.createElement("strong");

      preco.textContent = Number(anuncio.preco || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
      });

      const descricao = document.createElement("p");
      descricao.textContent = anuncio.descricao || "";

      info.append(nome, detalhes, preco, descricao);

      const botoes = document.createElement("div");
      botoes.className = "botoes-card";

      const editar = document.createElement("button");
      editar.textContent = "Editar";
      editar.addEventListener("click", () => editarAnuncio(anuncio));

      const excluir = document.createElement("button");
      excluir.textContent = "Excluir";
      excluir.className = "excluir";
      excluir.addEventListener("click", () => excluirAnuncio(anuncio._id));

      botoes.append(editar, excluir);
      card.append(img, info, botoes);

      lista.appendChild(card);
    });

  } catch (erro) {
    lista.textContent = erro.message;
  }
}

// CADASTRAR OU EDITAR PRODUTO
formAnuncio.addEventListener("submit", async event => {
  event.preventDefault();

  const id = document.getElementById("anuncio-id").value;
  const arquivo = fotoInput.files[0];

  if (!id && !arquivo) {
    document.getElementById("mensagem-form").textContent =
      "Selecione uma foto para o produto.";
    return;
  }

  const dados = new FormData();

  dados.append("nome", document.getElementById("nome").value.trim());
  dados.append("categoria", document.getElementById("categoria").value);
  dados.append("tamanho", document.getElementById("tamanho").value.trim());
  dados.append("estado", document.getElementById("estado").value);
  dados.append("preco", document.getElementById("preco").value);
  dados.append(
    "whatsapp",
    document.getElementById("whatsapp").value.replace(/\D/g, "")
  );
  dados.append("descricao", document.getElementById("descricao").value.trim());

  if (arquivo) {
    dados.append("foto", arquivo);
  }

  const mensagem = document.getElementById("mensagem-form");
  const botaoSalvar = document.getElementById("btn-salvar");

  mensagem.textContent = "";
  botaoSalvar.disabled = true;
  botaoSalvar.textContent = id ? "Salvando..." : "Cadastrando...";

  try {
    const resposta = await requisicao(
      id ? API + "/" + id : API,
      {
        method: id ? "PUT" : "POST",
        body: dados
      }
    );

    const retorno = await resposta.json();

    if (!resposta.ok) {
      throw new Error(retorno.mensagem || "Erro ao salvar o produto.");
    }

    mensagem.style.color = "green";
    mensagem.textContent = "Produto salvo com sucesso!";

    limparFormulario();
    await carregarAnuncios();

  } catch (erro) {
    mensagem.style.color = "#a04437";
    mensagem.textContent = erro.message;

  } finally {
    botaoSalvar.disabled = false;
    botaoSalvar.textContent = document.getElementById("anuncio-id").value
      ? "Salvar alterações"
      : "Cadastrar produto";
  }
});

// EDITAR PRODUTO
function editarAnuncio(anuncio) {
  limparFormulario();

  document.getElementById("anuncio-id").value = anuncio._id;

  [
    "nome",
    "categoria",
    "tamanho",
    "estado",
    "preco",
    "whatsapp",
    "descricao"
  ].forEach(campo => {
    document.getElementById(campo).value = anuncio[campo] ?? "";
  });

  // Mostrar a foto atual sem exigir uma nova
  if (anuncio.foto) {
    mostrarPreview(anuncio.foto);
  }

  document.getElementById("titulo-form").textContent = "Editar produto";
  document.getElementById("btn-salvar").textContent = "Salvar alterações";
  document.getElementById("btn-cancelar").hidden = false;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// EXCLUIR PRODUTO
async function excluirAnuncio(id) {
  if (!confirm("Tem certeza que deseja excluir este produto?")) {
    return;
  }

  try {
    const resposta = await requisicao(API + "/" + id, {
      method: "DELETE"
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      throw new Error(dados.mensagem || "Erro ao excluir.");
    }

    await carregarAnuncios();

  } catch (erro) {
    alert(erro.message);
  }
}

// LIMPAR FORMULÁRIO
function limparFormulario() {
  formAnuncio.reset();

  document.getElementById("anuncio-id").value = "";

  limparPreview();

  document.getElementById("titulo-form").textContent = "Adicionar um produto";
  document.getElementById("btn-salvar").textContent = "Cadastrar produto";
  document.getElementById("btn-cancelar").hidden = true;
  document.getElementById("mensagem-form").textContent = "";
}

// BOTÕES
document.getElementById("btn-cancelar").addEventListener("click", limparFormulario);
document.getElementById("btn-sair").addEventListener("click", sair);

// VERIFICAR SESSÃO
if (token) {
  mostrarPainel();
} else {
  sair();
}
