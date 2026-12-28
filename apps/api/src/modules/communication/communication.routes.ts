import { Router } from "express";
import messagerieRoute from "./messagerie/messagerie.routes.js";

const router = Router(); // Initialisation du routeur pour les routes de communication

router.use("/messagerie", messagerieRoute);

export default router;
