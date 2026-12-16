
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

dotenv.config({
  path: path.resolve(__dirname, '../.env')
});

const connectDB = require('./config/db');
const routes = require('./routes/aparelhoRoutes');

const app = express();

// Configurações gerais
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Caminhos das pastas
const publicPath = path.join(__dirname, '../public');
const frontendPath = path.join(__dirname, '../../frontend');
const uploadsPath = path.join(__dirname, '../uploads');

// Criar pasta de uploads caso não exista
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
}

// Arquivos estáticos
app.use(express.static(frontendPath));
app.use(express.static(publicPath));

// Disponibilizar fotos dos produtos
app.use('/uploads', express.static(uploadsPath));

// Página inicial
app.get('/', (req, res) => {
  const indexFrontend = path.join(frontendPath, 'index.html');
  const indexPublic = path.join(publicPath, 'index.html');

  if (fs.existsSync(indexFrontend)) {
    return res.sendFile(indexFrontend);
  }

  if (fs.existsSync(indexPublic)) {
    return res.sendFile(indexPublic);
  }

  return res.status(404).send('Página inicial não encontrada.');
});

// Conexão com o banco nas rotas da API
app.use('/api', async (req, res, next) => {
  if (
    req.path === '/' ||
    req.path === '' ||
    req.path === '/admin/login'
  ) {
    return next();
  }

  try {
    await connectDB();
    next();
  } catch (error) {
    console.error('Erro MongoDB:', error.message);

    return res.status(500).json({
      sucesso: false,
      mensagem: 'Não foi possível conectar ao banco de dados MongoDB.',
      erro: process.env.NODE_ENV === 'development'
        ? error.message
        : undefined
    });
  }
});

// Rotas da API
app.use('/api', routes);

// Página não encontrada
app.use((req, res) => {
  res.status(404).json({
    sucesso: false,
    mensagem: 'Página ou rota não encontrada.'
  });
});

// Tratamento de erros
app.use((err, req, res, next) => {
  console.error(err);

  if (err instanceof multer.MulterError) {
    const mensagem = err.code === 'LIMIT_FILE_SIZE'
      ? 'A imagem deve ter no máximo 5 MB.'
      : 'Não foi possível enviar a imagem.';

    return res.status(400).json({
      sucesso: false,
      mensagem
    });
  }

  return res.status(err.status || 500).json({
    sucesso: false,
    mensagem: err.message || 'Erro interno no servidor.'
  });
});

module.exports = app;
