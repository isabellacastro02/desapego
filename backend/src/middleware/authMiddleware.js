
const crypto = require('crypto');

function gerarToken() {
  const segredo = process.env.JWT_SECRET;

  if (!segredo) {
    throw new Error('JWT_SECRET não configurado.');
  }

  const agora = Math.floor(Date.now() / 1000);
  const cabecalho = Buffer.from(
    JSON.stringify({ alg: 'HS256', typ: 'JWT' })
  ).toString('base64url');

  const payload = Buffer.from(
    JSON.stringify({
      sub: 'admin',
      iat: agora,
      exp: agora + 8 * 60 * 60,
    })
  ).toString('base64url');

  const conteudo = `${cabecalho}.${payload}`;
  const assinatura = crypto
    .createHmac('sha256', segredo)
    .update(conteudo)
    .digest('base64url');

  return `${conteudo}.${assinatura}`;
}

function protegerAdmin(req, res, next) {
  try {
    const segredo = process.env.JWT_SECRET;
    const autorizacao = req.headers.authorization || '';
    const token = autorizacao.startsWith('Bearer ')
      ? autorizacao.slice(7)
      : '';

    if (!segredo || !token) {
      return res.status(401).json({
        sucesso: false,
        mensagem: 'Acesso não autorizado. Faça login.',
      });
    }

    const partes = token.split('.');
    if (partes.length !== 3) {
      throw new Error('Token inválido.');
    }

    const [cabecalho, payload, assinatura] = partes;
    const conteudo = `${cabecalho}.${payload}`;

    const assinaturaEsperada = crypto
      .createHmac('sha256', segredo)
      .update(conteudo)
      .digest();

    const assinaturaRecebida = Buffer.from(
      assinatura,
      'base64url'
    );

    if (
      assinaturaRecebida.length !== assinaturaEsperada.length ||
      !crypto.timingSafeEqual(assinaturaRecebida, assinaturaEsperada)
    ) {
      throw new Error('Assinatura inválida.');
    }

    const dados = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    );

    if (
      dados.sub !== 'admin' ||
      !Number.isFinite(dados.exp) ||
      dados.exp <= Math.floor(Date.now() / 1000)
    ) {
      throw new Error('Token expirado ou inválido.');
    }

    req.admin = true;
    next();
  } catch (error) {
    return res.status(401).json({
      sucesso: false,
      mensagem: 'Sessão inválida ou expirada. Entre novamente.',
    });
  }
}

module.exports = { gerarToken, protegerAdmin };
