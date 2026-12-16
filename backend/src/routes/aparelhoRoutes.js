
const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const controller = require("../controllers/aparelhoController");
const adminController = require("../controllers/adminController");
const { protegerAdmin } = require("../middleware/authMiddleware");

// Pasta onde as fotos serão armazenadas
const uploadsPath = path.join(__dirname, "../../uploads");

if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
}

// Configuração do upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsPath);
  },
  filename: (req, file, cb) => {
    const extensao = path.extname(file.originalname).toLowerCase();
    const nomeArquivo = `${Date.now()}-${require("crypto").randomBytes(8).toString("hex")}${extensao}`;
    cb(null, nomeArquivo);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const tiposPermitidos = ["image/jpeg", "image/png", "image/webp"];

    if (tiposPermitidos.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Formato inválido. Envie uma imagem JPG, PNG ou WEBP."));
    }
  }
});

// Verificar API
router.get("/", controller.healthCheck);

// Login
router.post("/admin/login", adminController.login);

// Consultas públicas
router.get("/aparelhos", controller.listar);
router.get("/aparelhos/:id", controller.buscarPorId);

// Alterações protegidas
router.post(
  "/aparelhos",
  protegerAdmin,
  upload.single("foto"),
  controller.criar
);

router.put(
  "/aparelhos/:id",
  protegerAdmin,
  upload.single("foto"),
  controller.atualizar
);

router.delete(
  "/aparelhos/:id",
  protegerAdmin,
  controller.excluir
);

module.exports = router;
