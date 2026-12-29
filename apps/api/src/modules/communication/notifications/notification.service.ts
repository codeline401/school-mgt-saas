import type { Prisma } from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import type { ListNotificationsQuery } from "./notification.schema.js";

type UserContext = {
  userId: string;
  schoolId: string | null;
};

type Db = Prisma.TransactionClient | typeof prisma;

export type NotificationInput = {
  userId: string;
  schoolId: string;
  message: string;
  lien?: string | null;
};

export class NotificationError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
  ) {
    super(message);
    this.name = "NotificationError";
  }
}

export class NotificationService {
  /**
   * Périmètre d'accès : uniquement les notifications de l'utilisateur,
   * restreintes à son école lorsqu'il en a une.
   */
  private static scope(user: UserContext): Prisma.NotificationWhereInput {
    return {
      userId: user.userId,
      ...(user.schoolId ? { schoolId: user.schoolId } : {}),
    };
  }

  /**
   * Liste paginée des notifications de l'utilisateur (les plus récentes d'abord)
   * @param user Le contexte de l'utilisateur
   * @param query Filtres : lu (optionnel), page, limit
   */
  static async list(user: UserContext, query: ListNotificationsQuery) {
    return prisma.notification.findMany({
      where: {
        ...this.scope(user),
        ...(query.lu !== undefined ? { lu: query.lu } : {}),
      },
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
  }

  /**
   * Nombre de notifications non lues, utilisé par le badge de la cloche
   */
  static async getUnreadCount(user: UserContext) {
    const count = await prisma.notification.count({
      where: { ...this.scope(user), lu: false },
    });
    return { count };
  }

  /**
   * Marque une notification comme lue
   * @throws NotificationError 404 si elle n'existe pas ou n'appartient pas à l'utilisateur
   */
  static async markAsRead(id: string, user: UserContext) {
    const result = await prisma.notification.updateMany({
      where: { id, ...this.scope(user) },
      data: { lu: true },
    });

    if (result.count === 0) {
      throw new NotificationError("Notification introuvable.", 404);
    }

    return prisma.notification.findUniqueOrThrow({ where: { id } });
  }

  /**
   * Marque toutes les notifications non lues de l'utilisateur comme lues
   */
  static async markAllAsRead(user: UserContext) {
    const result = await prisma.notification.updateMany({
      where: { ...this.scope(user), lu: false },
      data: { lu: true },
    });
    return { ok: true, count: result.count };
  }

  /**
   * Supprime une notification de l'utilisateur
   * @throws NotificationError 404 si elle n'existe pas ou n'appartient pas à l'utilisateur
   */
  static async remove(id: string, user: UserContext) {
    const result = await prisma.notification.deleteMany({
      where: { id, ...this.scope(user) },
    });

    if (result.count === 0) {
      throw new NotificationError("Notification introuvable.", 404);
    }

    return { ok: true };
  }

  /**
   * Point d'entrée unique pour créer une ou plusieurs notifications depuis les autres modules.
   * Accepte un client transactionnel pour rester atomique avec l'action métier.
   */
  static async notify(
    data: NotificationInput | NotificationInput[],
    db: Db = prisma,
  ) {
    const rows = Array.isArray(data) ? data : [data];
    if (rows.length === 0) return { count: 0 };

    return db.notification.createMany({
      data: rows.map((row) => ({ ...row, lien: row.lien ?? null })),
    });
  }

  /**
   * Marque comme lues les notifications d'un utilisateur pointant vers un lien donné
   * @param user L'utilisateur pour lequel marquer les notifications comme lues
   * @param lien Le lien des notifications à marquer comme lues
   * @returns Le nombre de notifications mises à jour
   */
  static async markReadByLien(user: UserContext, lien: string) {
    return prisma.notification.updateMany({
      where: { ...this.scope(user), lien, lu: false },
      data: { lu: true },
    });
  }
}
