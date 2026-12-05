import { Router } from "express";
import { authenticate } from "../middlewares/authMiddleware.js";
import {
  createClasseDocument,
  createClasseDocumentUploadUrl,
  deleteClasseDocument,
  getClasseDocuments,
  openClasseDocument,
} from "../controllers/documentController.js";

const router = Router({ mergeParams: true });

// Lecture : tout utilisateur authentifié de l'école (ELEVE, PARENT inclus)
router.get("/", authenticate, getClasseDocuments);

// Upload direct vers R2 avec une URL signée, sans stockage local.
router.post("/upload-url", authenticate, createClasseDocumentUploadUrl);
router.post("/", authenticate, createClasseDocument);
router.get("/:documentId/open", authenticate, openClasseDocument);

// Suppression : l'auteur lui-même, ou ADMIN / SUDO_ADMIN (vérifié dans le contrôleur)
router.delete("/:documentId", authenticate, deleteClasseDocument);

export default router;
