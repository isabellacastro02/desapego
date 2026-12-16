
const crypto = require('crypto');
const { gerarToken } = require('../middleware/authMiddleware');

function compararSeguro(valor1, valor2) {
  const a = Buffer.from(String(valor1 || ''));
  const b = Buffer.from(String(valor2 || ''));

  if (a.length !== b.length) {
    return false;
  }

  return crypto.timingSafeEqual(a, b);
}

exports.login = (req, res) => {
  const { usuario, senha } = req.body;

  const usuarioCorreto = process.env.ADMIN_USERNAME;
  const senhaCorreta = process.env.ADMIN_PASSWORD;

  if (!usuarioCorreto || !senhaCorreta || !process.env.JWT_SECRET) {
    return res.status(500).json({
      sucesso: false,
      mensagem: 'A autenticação administrativa não foi configurada.',
    });
  }

  const usuarioValido = compararSeguro(usuario, usuarioCorreto);
  const senhaValida = compararSeguro(senha, senhaCorreta);

  if (!usuarioValido || !senhaValida) {
    return res.status(401).json({
      sucesso: false,
      mensagem: 'Usuário ou senha incorretos.',
    });
  }

  return res.status(200).json({
    sucesso: true,
    mensagem: 'Login realizado com sucesso.',
    token: gerarToken(),
  });
};
