import { Router } from "express";
import messagerieRoute from "./messagerie/messagerie.routes.js";
import notificationRoute from "./notifications/notification.routes.js";
import annonceRoute from "./annonces/annonce.routes.js";

const router = Router(); // Initialisation du routeur pour les routes de communication

router.use("/messagerie", messagerieRoute); // Routes pour la messagerie
router.use("/notifications", notificationRoute); // Routes pour les notifications
router.use("/annonces", annonceRoute); // Routes pour les annonces

export default router;
