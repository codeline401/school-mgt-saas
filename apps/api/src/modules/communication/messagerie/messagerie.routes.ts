import { Router } from "express";
import {
  authenticate,
  authorizeRoles,
} from "../../../middlewares/authMiddleware.js";
import { Role } from "../../../generated/prisma/browser.js";
import {
  archiveConversation,
  createConversation,
  getContact,
  getConversation,
  getConversations,
  markConversationRead,
  sendMessage,
} from "./messagerie.controller.js";

const router = Router();

router.use(authenticate); // Applique le middleware d'authentification à toutes les routes définies après cette ligne

const allInternalRoles = [
  Role.SUDO_ADMIN,
  Role.ADMIN,
  Role.PARENT,
  Role.PROF,
  Role.USER,
]; // Liste de tous les rôles internes autorisés à accéder aux routes de messagerie

router.get("/contacts", authorizeRoles(...allInternalRoles), getContact);
router.get(
  "/conversations",
  authorizeRoles(...allInternalRoles),
  getConversations,
);
router.get(
  "/conversations/:id",
  authorizeRoles(...allInternalRoles),
  getConversation,
);
router.post(
  "/conversations",
  authorizeRoles(...allInternalRoles),
  createConversation,
);
router.post(
  "/conversations/:id/messages",
  authorizeRoles(...allInternalRoles),
  sendMessage,
);
router.patch(
  "/conversations/:id/read",
  authorizeRoles(...allInternalRoles),
  markConversationRead,
);
router.patch(
  "/conversations/:id/archive",
  authorizeRoles(...allInternalRoles),
  archiveConversation,
);

export default router; // Export du routeur de messagerie avec toutes les routes définies et protégées par l'authentification et l'autorisation des rôles
