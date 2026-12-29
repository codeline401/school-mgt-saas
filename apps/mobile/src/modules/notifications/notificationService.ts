import { API_BASE_URL } from "../../config/api";
import { getToken } from "../auth/sessionStorage";
import type { NotificationFilters, NotificationItem } from "./types";

const BASE_URL = `${API_BASE_URL}/api/communication/notifications`;
const SESSION_EXPIRED = "Session expirée. Reconnecte-toi.";

/**
 * Exécute une requête authentifiée vers l'API des notifications
 * @param path Le chemin relatif à l'URL de base
 * @param method La méthode HTTP
 * @param errorMessage Le message d'erreur si la réponse n'est pas OK
 * @param sessionToken Le token de session (celui du stockage sécurisé si absent)
 */
async function request(
  path: string,
  method: "GET" | "PATCH" | "DELETE",
  errorMessage: string,
  sessionToken?: string,
): Promise<Response> {
  const token = sessionToken ?? (await getToken());

  if (!token) {
    throw new Error(SESSION_EXPIRED);
  }

  let response: Response;

  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error("Impossible de joindre le serveur.");
  }

  if (response.status === 401) {
    throw new Error(SESSION_EXPIRED);
  }

  if (!response.ok) {
    throw new Error(errorMessage);
  }

  return response;
}

/**
 * Liste paginée des notifications de l'utilisateur connecté
 * @param filters Les filtres de pagination et de lecture
 * @param sessionToken Le token de session (optionnel)
 * @returns La liste des notifications correspondant aux filtres
 */
export async function getNotifications(
  filters: NotificationFilters,
  sessionToken?: string,
): Promise<NotificationItem[]> {
  const query = [`page=${filters.page}`, `limit=${filters.limit}`];
  if (filters.lu !== undefined) query.push(`lu=${filters.lu}`);

  const response = await request(
    `?${query.join("&")}`,
    "GET",
    "Impossible de charger les notifications.",
    sessionToken,
  );

  return response.json();
}

/**
 * Nombre de notifications non lues (badge de l'onglet)
 * @param sessionToken Le token de session (optionnel)
 * @returns Le nombre de notifications non lues
 */
export async function getUnreadCount(sessionToken?: string): Promise<number> {
  const response = await request(
    "/unread-count",
    "GET",
    "Impossible de charger le nombre de notifications.",
    sessionToken,
  );

  const data = (await response.json()) as { count: number };
  return data.count;
}

/**
 * Marque une notification comme lue
 * @param id L'identifiant de la notification à marquer comme lue
 * @param sessionToken Le token de session (optionnel)
 * @returns Une promesse résolue lorsque la notification est marquée comme lue
 */
export async function markNotificationRead(
  id: string,
  sessionToken?: string,
): Promise<void> {
  await request(
    `/${id}/read`,
    "PATCH",
    "Impossible de marquer la notification comme lue.",
    sessionToken,
  );
}

/**
 * Marque toutes les notifications comme lues
 * @param sessionToken Le token de session (optionnel)
 */
export async function markAllNotificationsRead(
  sessionToken?: string,
): Promise<void> {
  await request(
    "/read-all",
    "PATCH",
    "Impossible de marquer les notifications comme lues.",
    sessionToken,
  );
}

/**
 * Supprime une notification
 * @param id L'identifiant de la notification à supprimer
 * @param sessionToken Le token de session (optionnel)
 * @returns Une promesse résolue lorsque la notification est supprimée
 */
export async function deleteNotification(
  id: string,
  sessionToken?: string,
): Promise<void> {
  await request(
    `/${id}`,
    "DELETE",
    "Impossible de supprimer la notification.",
    sessionToken,
  );
}
