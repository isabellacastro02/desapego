
const express = require("express");
const router = express.Router();
const multer = require("multer");

const controller = require("../controllers/aparelhoController");
const adminController = require("../controllers/adminController");
const { protegerAdmin } = require("../middleware/authMiddleware");

// A foto fica na memória e depois é salva no MongoDB
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 4 * 1024 * 1024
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

// Foto de um produto
router.get("/fotos/:id", controller.foto);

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
