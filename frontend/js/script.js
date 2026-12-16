
const API_URL = "";
const WHATSAPP = "5519992926774";

const grade = document.getElementById("grade");
const categoria = document.getElementById("categoria");
const contador = document.getElementById("contador");
const status = document.getElementById("status");

let anuncios = [];

document.addEventListener("DOMContentLoaded", carregarAnuncios);

async function carregarAnuncios() {
  status.textContent = "Carregando anúncios...";

  try {
    const resposta = await fetch(`${API_URL}/api/aparelhos`);

    if (!resposta.ok) {
      throw new Error("Não foi possível carregar os anúncios.");
    }

    const dados = await resposta.json();

    anuncios = Array.isArray(dados)
      ? dados
      : dados.dados || [];

    renderizarAnuncios();
  } catch (erro) {
    console.error(erro);
    status.textContent =
      "Não foi possível carregar os produtos. Tente novamente mais tarde.";
    contador.textContent = "Erro ao carregar";
  }
}

function renderizarAnuncios() {
  grade.innerHTML = "";

  const categoriaSelecionada = categoria.value;

  const filtrados = anuncios.filter(anuncio => {
    return !categoriaSelecionada ||
      normalizar(anuncio.categoria) === normalizar(categoriaSelecionada);
  });

  contador.textContent =
    `${filtrados.length} ${filtrados.length === 1 ? "peça disponível" : "peças disponíveis"}`;

  if (filtrados.length === 0) {
    status.textContent = "Nenhuma peça encontrada nesta categoria.";
    return;
  }

  status.textContent = "";

  filtrados.forEach(anuncio => {
    const card = document.createElement("article");
    card.className = "produto-card";

    const imagem = document.createElement("img");
    imagem.className = "produto-imagem";
    imagem.src = anuncio.foto || "";
    imagem.alt = anuncio.nome || "Produto";
    imagem.loading = "lazy";
    imagem.onerror = () => {
      imagem.src = "https://placehold.co/500x600?text=Foto+indisponivel";
    };

    const conteudo = document.createElement("div");
    conteudo.className = "produto-conteudo";

    const nome = document.createElement("h3");
    nome.textContent = anuncio.nome || "Produto sem nome";

    const tipo = document.createElement("p");
    tipo.className = "produto-categoria";
    tipo.textContent = anuncio.categoria || "";

    const tamanho = document.createElement("p");
    tamanho.className = "produto-tamanho";
    tamanho.textContent = anuncio.tamanho
      ? `Tamanho: ${anuncio.tamanho}`
      : "";

    const descricao = document.createElement("p");
    descricao.className = "produto-descricao";
    descricao.textContent = anuncio.descricao || "";

    const preco = document.createElement("p");
    preco.className = "produto-preco";
    preco.textContent = Number(anuncio.preco || 0).toLocaleString(
      "pt-BR",
      { style: "currency", currency: "BRL" }
    );

    const botao = document.createElement("a");
    botao.className = "botao-whatsapp";
    botao.textContent = "Tenho interesse";

    const mensagem = `Olá! Tenho interesse no produto: ${anuncio.nome || "Produto"}. Gostaria de mais informações.`;

    botao.href =
      `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`;

    botao.target = "_blank";
    botao.rel = "noopener noreferrer";

    conteudo.append(nome, tipo, tamanho, descricao, preco, botao);
    card.append(imagem, conteudo);
    grade.appendChild(card);
  });
}

function normalizar(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

categoria.addEventListener("change", renderizarAnuncios);
