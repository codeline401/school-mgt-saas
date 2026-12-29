import { Request, Response } from "express";
import { ZodError } from "zod";
import {
  NotificationError,
  NotificationService,
} from "./notification.service.js";
import {
  listNotificationsQuerySchema,
  notificationParamsSchema,
} from "./notification.schema.js";

/**
 * Récupère le contexte de l'utilisateur authentifié.
 * Le schoolId peut être nul (SUDO_ADMIN sans école choisie) : la liste sera alors vide.
 */
function getContext(req: Request) {
  if (!req.user) {
    throw new NotificationError("Utilisateur non authentifié.", 401);
  }

  return {
    userId: req.user.id,
    schoolId: req.user.schoolId ?? null,
  };
}

function sendError(res: Response, error: unknown, fallback: string): Response {
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: "Données invalides",
      details: error.issues,
    });
  }

  if (error instanceof NotificationError) {
    return res.status(error.status).json({ message: error.message });
  }

  console.error("Erreur notifications:", error);
  return res.status(500).json({ message: fallback });
}

// GET /api/notifications?lu=false&page=1&limit=20
export async function getNotifications(req: Request, res: Response) {
  try {
    const query = listNotificationsQuerySchema.parse(req.query);
    const notifications = await NotificationService.list(
      getContext(req),
      query,
    );
    return res.status(200).json(notifications);
  } catch (error) {
    return sendError(
      res,
      error,
      "Erreur lors de la récupération des notifications",
    );
  }
}

// GET /api/notifications/unread-count
export async function getUnreadCount(req: Request, res: Response) {
  try {
    const result = await NotificationService.getUnreadCount(getContext(req));
    return res.status(200).json(result);
  } catch (error) {
    return sendError(
      res,
      error,
      "Erreur lors du comptage des notifications non lues",
    );
  }
}

// PATCH /api/notifications/:id/read
export async function markAsRead(req: Request, res: Response) {
  try {
    const { id } = notificationParamsSchema.parse(req.params);
    const notification = await NotificationService.markAsRead(
      id,
      getContext(req),
    );
    return res.status(200).json(notification);
  } catch (error) {
    return sendError(res, error, "Erreur lors du marquage de la notification");
  }
}

// PATCH /api/notifications/read-all
export async function markAllAsRead(req: Request, res: Response) {
  try {
    const result = await NotificationService.markAllAsRead(getContext(req));
    return res.status(200).json(result);
  } catch (error) {
    return sendError(res, error, "Erreur lors du marquage des notifications");
  }
}

// DELETE /api/notifications/:id
export async function deleteNotification(req: Request, res: Response) {
  try {
    const { id } = notificationParamsSchema.parse(req.params);
    const result = await NotificationService.remove(id, getContext(req));
    return res.status(200).json(result);
  } catch (error) {
    return sendError(
      res,
      error,
      "Erreur lors de la suppression de la notification",
    );
  }
}
