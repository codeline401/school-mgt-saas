import { API_BASE_URL } from "../../config/api";
import type { AnnonceFilters, AnnoncesResponse, MonAnnonce } from "./types";

const BASE_URL = `${API_BASE_URL}/api/communication/annonces`;

export class AnnonceUnavailableError extends Error {
  constructor() {
    super("Cette annonce n'est plus disponible.");
    this.name = "AnnonceUnavailableError";
  }
}

/**
 * Requête générique vers l'API des annonces.
 * @param sessionToken Le token de session de l'utilisateur.
 * @param path Le chemin de l'API à appeler.
 * @param errorMessage Le message d'erreur à afficher en cas d'échec.
 * @param method La méthode HTTP à utiliser ("GET" ou "PATCH").
 * @param filters Les filtres à appliquer à la requête (optionnel).
 * @returns La réponse de l'API typée selon T.
 */
async function request<T>(
  sessionToken: string,
  path: string,
  errorMessage: string,
  method: "GET" | "PATCH" = "GET",
  filters?: AnnonceFilters,
): Promise<T> {
  const query = filters
    ? `?${new URLSearchParams(
        Object.entries(filters).reduce<Record<string, string>>(
          (params, [key, value]) => {
            if (value !== undefined) params[key] = String(value);
            return params;
          },
          {},
        ),
      ).toString()}`
    : "";

  let response: Response;

  try {
    response = await fetch(`${BASE_URL}${path}${query}`, {
      method,
      headers: { Authorization: `Bearer ${sessionToken}` },
    });
  } catch {
    throw new Error("Impossible de joindre le serveur.");
  }

  if (response.status === 401) {
    throw new Error("Session expirée. Reconnecte-toi.");
  }

  if (response.status === 404) {
    throw new AnnonceUnavailableError();
  }

  if (!response.ok) {
    throw new Error(errorMessage);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new Error("Impossible de lire la réponse du serveur.");
  }
}

/**
 * Récupère la liste des annonces selon les filtres spécifiés.
 * @param sessionToken Le token de session de l'utilisateur.
 * @param filters Les filtres à appliquer à la requête.
 * @returns La réponse de l'API contenant les annonces.
 */
export function getAnnonces(
  sessionToken: string,
  filters: AnnonceFilters,
): Promise<AnnoncesResponse> {
  return request(
    sessionToken,
    "",
    "Impossible de charger les annonces.",
    "GET",
    filters,
  );
}

export function getAnnonce(
  sessionToken: string,
  id: string,
): Promise<MonAnnonce> {
  return request(
    sessionToken,
    `/${encodeURIComponent(id)}`,
    "Impossible de charger l'annonce.",
  );
}

/**
 * Marque une annonce comme lue.
 * @param sessionToken Le token de session de l'utilisateur.
 * @param id L'identifiant de l'annonce à marquer comme lue.
 * @returns La réponse de l'API contenant l'annonce mise à jour.
 */
export function markAnnonceRead(
  sessionToken: string,
  id: string,
): Promise<MonAnnonce> {
  return request(
    sessionToken,
    `/${encodeURIComponent(id)}/read`,
    "Impossible de marquer l'annonce comme lue.",
    "PATCH",
  );
}

/**
 * Accuse réception d'une annonce.
 * @param sessionToken Le token de session de l'utilisateur.
 * @param id L'identifiant de l'annonce à accuser.
 * @returns La réponse de l'API contenant l'annonce mise à jour.
 */
export function accuserAnnonce(
  sessionToken: string,
  id: string,
): Promise<MonAnnonce> {
  return request(
    sessionToken,
    `/${encodeURIComponent(id)}/accuse`,
    "Impossible de confirmer la réception.",
    "PATCH",
  );
}
