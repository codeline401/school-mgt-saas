import { API_BASE_URL } from "../../config/api";
import { getToken } from "../auth/sessionStorage";

/**
 * Liste les conversations de l'utilisateur connecté
 * @returns {Promise<any>} La liste des conversations de l'utilisateur connecté
 * @returns {Promise<any>} Les détails de la conversation spécifiée
 */
export async function getConversations(sessionToken?: string) {
  const token = sessionToken ?? (await getToken()); // Retrieve the authentication token for the current user

  if (!token) {
    throw new Error("Session expiree. Reconnectez-vous."); // Throw an error if the authentication token is not available
  }

  const response = await fetch(
    `${API_BASE_URL}/api/communication/messagerie/conversations`,
    {
      headers: {
        Authorization: `Bearer ${token}`, // Include the authentication token in the request headers
      },
    },
  );

  if (response.status === 401) {
    throw new Error("Session expiree. Reconnectez-vous."); // Throw an error if the response status is 401 (Unauthorized)
  }

  if (!response.ok) {
    throw new Error("Erreur lors de la récupération des conversations."); // Throw an error if the response status is not OK
  }

  return await response.json(); // Return the response data as JSON
}

/**
 * Récupère les détails d'une conversation spécifiée par son identifiant
 * @param conversationId L'identifiant de la conversation à récupérer
 * @returns {Promise<any>} Les détails de la conversation spécifiée
 */
export async function getConversation(
  conversationId: string,
  sessionToken?: string,
) {
  const token = sessionToken ?? (await getToken());

  if (!token) {
    throw new Error("Session expirée. Reconnecte-toi.");
  }

  const response = await fetch(
    `${API_BASE_URL}/api/communication/messagerie/conversations/${conversationId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (response.status === 401) {
    throw new Error("Session expirée. Reconnecte-toi.");
  }

  if (!response.ok) {
    throw new Error("Impossible de charger cette conversation.");
  }

  return response.json();
}

export async function markConversationRead(
  conversationId: string,
  messageId: string,
  sessionToken?: string,
): Promise<void> {
  const token = sessionToken ?? (await getToken());
  if (!token) throw new Error("Session expirée. Reconnecte-toi.");

  const response = await fetch(
    `${API_BASE_URL}/api/communication/messagerie/conversations/${conversationId}/read`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ messageId }),
    },
  );

  if (response.status === 401) {
    throw new Error("Session expirée. Reconnecte-toi.");
  }
  if (!response.ok) {
    throw new Error("Impossible de confirmer la lecture du message.");
  }
}

/**
 * Envoie un message dans une conversation spécifiée
 * @param conversationId L'identifiant de la conversation à laquelle envoyer le message
 * @param contenu Le contenu du message à envoyer
 * @param clientRequestId L'identifiant unique de la requête client pour éviter les doublons
 * @returns {Promise<any>} La réponse du serveur après l'envoi du message
 */
export async function sendMessage(
  conversationId: string,
  contenu: string,
  clientRequestId: string,
  sessionToken?: string,
) {
  const token = sessionToken ?? (await getToken());

  if (!token) {
    throw new Error("Session expirée. Reconnecte-toi.");
  }

  const response = await fetch(
    `${API_BASE_URL}/api/communication/messagerie/conversations/${conversationId}/messages`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        contenu,
        clientRequestId,
      }),
    },
  );

  if (response.status === 401) {
    throw new Error("Session expirée. Reconnecte-toi.");
  }

  if (!response.ok) {
    throw new Error("Impossible d'envoyer le message.");
  }

  return response.json();
}

export async function getContacts(sessionToken?: string) {
  const token = sessionToken ?? (await getToken());

  if (!token) {
    throw new Error("Session expirée. Reconnecte-toi.");
  }

  const response = await fetch(
    `${API_BASE_URL}/api/communication/messagerie/contacts`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (response.status === 401) {
    throw new Error("Session expirée. Reconnecte-toi.");
  }

  if (!response.ok) {
    throw new Error("Impossible de charger les destinataires.");
  }

  return response.json();
}

export async function createConversation(
  input: {
    sujet: string;
    destinataireId: string;
    contenu: string;
    clientRequestId: string;
  },
  sessionToken?: string,
) {
  const token = sessionToken ?? (await getToken());

  if (!token) {
    throw new Error("Session expirée. Reconnecte-toi.");
  }

  const response = await fetch(
    `${API_BASE_URL}/api/communication/messagerie/conversations`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    },
  );

  if (response.status === 401) {
    throw new Error("Session expirée. Reconnecte-toi.");
  }

  if (!response.ok) {
    let message = "Impossible de créer la conversation.";

    try {
      const data = await response.json();
      if (typeof data?.message === "string") message = data.message;
    } catch {
      // Conserve le message générique si la réponse n'est pas du JSON.
    }

    throw new Error(message);
  }

  return response.json();
}
