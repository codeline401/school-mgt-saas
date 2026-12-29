import { Router } from "express";
import { authenticate } from "../../../middlewares/authMiddleware.js";
import {
  deleteNotification,
  getNotifications,
  getUnreadCount,
  markAllAsRead,
  markAsRead,
} from "./notification.controller.js";

const router = Router();

router.use(authenticate); // Tout utilisateur connecté a ses propres notifications

// Les routes fixes doivent rester avant les routes "/:id"
router.get("/", getNotifications);
router.get("/unread-count", getUnreadCount);
router.patch("/read-all", markAllAsRead);
router.patch("/:id/read", markAsRead);
router.delete("/:id", deleteNotification);

export default router;
