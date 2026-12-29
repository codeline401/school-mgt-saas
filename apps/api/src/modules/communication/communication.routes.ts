import { Router } from "express";
import messagerieRoute from "./messagerie/messagerie.routes.js";
import notificationRoute from "./notifications/notification.routes.js";

const router = Router(); // Initialisation du routeur pour les routes de communication

router.use("/messagerie", messagerieRoute); // Routes pour la messagerie
router.use("/notifications", notificationRoute); // Routes pour les notifications

export default router;
