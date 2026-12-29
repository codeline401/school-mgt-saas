import * as SecureStore from "expo-secure-store"; // Utilisé pour stocker de manière sécurisée les informations de session

const TOKEN_KEY = "auth_token"; // Clé utilisée pour stocker le token dans SecureStore
const USER_ID_KEY = "auth_user_id";
const SESSION_INVALIDATED_KEY = "auth_session_invalidated";

// Enregistre uniquement le jeton, jamais le mot de passe
/**
 * Enregistre le jeton d'authentification de manière sécurisée sur l'appareil
 * @param token Le jeton d'authentification à enregistrer de manière sécurisée
 */
export async function saveToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch {
    throw new Error("Impossible d'enregistrer la session sur cet appareil");
  }
}

export async function saveSession(
  token: string,
  userId: string,
): Promise<void> {
  try {
    await SecureStore.setItemAsync(SESSION_INVALIDATED_KEY, "1");
    await SecureStore.setItemAsync(USER_ID_KEY, userId);
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    await SecureStore.deleteItemAsync(SESSION_INVALIDATED_KEY);
  } catch {
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
    await SecureStore.deleteItemAsync(USER_ID_KEY).catch(() => undefined);
    throw new Error("Impossible d'enregistrer la session sur cet appareil");
  }
}

/**
 * Récupère le jeton d'authentification stocké de manière sécurisée sur l'appareil
 * @returns Le jeton d'authentification stocké de manière sécurisée, ou null s'il n'existe pas
 */
export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY); // Récupère le jeton de manière sécurisée
}

export async function saveUserId(userId: string): Promise<void> {
  await SecureStore.setItemAsync(USER_ID_KEY, userId);
}

export async function getUserId(): Promise<string | null> {
  return SecureStore.getItemAsync(USER_ID_KEY);
}

export async function hasInvalidatedSession(): Promise<boolean> {
  return (await SecureStore.getItemAsync(SESSION_INVALIDATED_KEY)) === "1";
}

/**
 * Supprime le jeton d'authentification stocké de manière sécurisée sur l'appareil
 */
export async function deleteToken(): Promise<{ logoutSafe: boolean }> {
  const invalidationStored = await SecureStore.setItemAsync(
    SESSION_INVALIDATED_KEY,
    "1",
  )
    .then(() => true)
    .catch(() => false);

  const tokenDeleted = await SecureStore.deleteItemAsync(TOKEN_KEY)
    .then(() => true)
    .catch(() => false);

  const userIdDeleted = await SecureStore.deleteItemAsync(USER_ID_KEY)
    .then(() => true)
    .catch(() => false);

  if (tokenDeleted && userIdDeleted) {
    await SecureStore.deleteItemAsync(SESSION_INVALIDATED_KEY).catch(
      () => undefined,
    );
    return { logoutSafe: true };
  }

  // A saved marker blocks restore and lets startup retry a failed ID cleanup.
  return { logoutSafe: tokenDeleted || invalidationStored };
}
