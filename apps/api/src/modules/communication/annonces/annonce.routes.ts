import { Router } from "express";
import {
  authenticate,
  authorizeRoles,
} from "../../../middlewares/authMiddleware.js";
import { Role } from "../../../generated/prisma/enums.js";
import {
  accuserReception,
  archiverAnnonce,
  createAnnonce,
  deleteAnnonce,
  getGestion,
  getMonAnnonce,
  getSuivi,
  listGestion,
  listMesAnnonces,
  markAsRead,
  publierAnnonce,
  updateAnnonce,
} from "./annonce.controller.js";

const router = Router();

router.use(authenticate);

const adminOnly = authorizeRoles(Role.ADMIN, Role.SUDO_ADMIN);

// Gestion : à déclarer avant les routes "/:id" pour que "gestion" ne soit pas pris pour un id
router.get("/gestion", adminOnly, listGestion);
router.post("/gestion", adminOnly, createAnnonce);
router.get("/gestion/:id", adminOnly, getGestion);
router.get("/gestion/:id/suivi", adminOnly, getSuivi);
router.put("/gestion/:id", adminOnly, updateAnnonce);
router.post("/gestion/:id/publier", adminOnly, publierAnnonce);
router.post("/gestion/:id/archiver", adminOnly, archiverAnnonce);
router.delete("/gestion/:id", adminOnly, deleteAnnonce);

// Annonces reçues par l'utilisateur connecté (tous rôles)
router.get("/", listMesAnnonces);
router.get("/:id", getMonAnnonce);
router.patch("/:id/read", markAsRead);
router.patch("/:id/accuse", accuserReception);

export default router;
