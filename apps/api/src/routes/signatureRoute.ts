import multer from "multer";
import { Router } from "express";

import { Role } from "../generated/prisma/enums.js";
import { authenticate, authorizeRoles } from "../middlewares/authMiddleware.js";
import {
  deleteSignature,
  getMySignature,
  getSignatureBase64,
  uploadSignature,
} from "../controllers/signatureController.js";

const upload = multer({
  storage: multer.memoryStorage(), // Stocke les fichiers en mémoire plutôt que sur le disque pendant la requête
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (["image/png", "image/jpeg", "image/jpg"].includes(file.mimetype)) {
      return callback(null, true);
    }

    callback(new Error("Seules les images PNG et JPEG sont acceptées."));
  },
});

const router = Router();

const casSign = [Role.SUDO_ADMIN, Role.ADMIN, Role.PROF];

/**
 * GET /api/signature
 * Retourne la signature de l'user connecté.
 */
router.get("/", authenticate, authorizeRoles(...casSign), getMySignature);

/**
 * POST /api/signature/upload
 */
router.post(
  "/upload",
  authenticate,
  authorizeRoles(...casSign),
  upload.single("signature"),
  uploadSignature,
);

/**
 * DELETE /api/signature
 * Supprime la signature de l'user connecté.
 */
router.delete("/", authenticate, authorizeRoles(...casSign), deleteSignature);

/**
 * GET /api/signature/file/:userId
 * Retourne la signature d'un user en base64 (usage interne de bulletins)
 */
router.get(
  "/file/:userId",
  authenticate,
  authorizeRoles(...casSign),
  getSignatureBase64,
);

export default router;
