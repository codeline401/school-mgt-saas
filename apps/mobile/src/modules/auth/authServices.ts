import { API_BASE_URL } from "../../config/api";

type LoginInput = {
  email: string; // L'adresse email de l'utilisateur
  password: string; // Le mot de passe de l'utilisateur
};

type LoginResult = {
  token: string; // Le token d'authentification de l'utilisateur
  user: {
    id: string; // L'identifiant de l'utilisateur
    prenom: string; // Le prénom de l'utilisateur
    role: string; // Le rôle de l'utilisateur
  };
};

/**
 * Vérifie si une valeur est un objet non nul
 * @param value La valeur à vérifier
 * @returns true si la valeur est un objet non nul, false sinon
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null; // Vérifie si la valeur est un objet non nul
}

/**
 * Effectue la connexion de l'utilisateur avec les informations fournies
 * @param input Les informations de connexion de l'utilisateur
 * @returns Les informations de l'utilisateur et le token d'authentification
 */
export async function login(input: LoginInput): Promise<LoginResult> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST", // Méthode HTTP utilisée pour la requête
      headers: {
        "Content-Type": "application/json", // Indique que le corps de la requête est au format JSON
      },
      body: JSON.stringify({
        email: input.email.trim(),
        password: input.password,
      }), // Corps de la requête contenant les informations de connexion
    });
  } catch (error) {
    throw new Error("Imppossible de joindre le serveur");
  }

  let data: unknown; // Les données de la réponse de l'API

  try {
    data = await response.json(); // Récupère les données de la réponse au format JSON
  } catch (error) {
    throw new Error("Impossible de lire la réponse du serveur");
  }

  if (!response.ok) {
    const message =
      isRecord(data) && typeof data.error === "string"
        ? data.error
        : "La connexion a echoue. Verifie les informations saisies.";
    throw new Error(message); // Lance une erreur avec le message approprié si la réponse n'est pas OK
  }

  // Le choix d'ecole du SUDO_ADMIN sera traite dans un parcourd distinct

  if (isRecord(data) && data.requireSchool === true) {
    throw new Error("La selection d'ecole n'est pas encore disponible.");
  }

  if (
    !isRecord(data) ||
    typeof data.token !== "string" ||
    !isRecord(data.user) ||
    typeof data.user.id !== "string" ||
    typeof data.user.prenom !== "string" ||
    typeof data.user.role !== "string"
  ) {
    throw new Error("La reponse de connexion est invalide.");
  }

  return {
    token: data.token,
    user: {
      id: data.user.id,
      prenom: data.user.prenom,
      role: data.user.role,
    },
  };
}

/**
 * Valide un token d'authentification
 * @param token Le token d'authentification à valider
 * @returns `true` si le token est valide, `false` si le token est invalide
 */
export async function validateToken(token: string): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/communication/notifications`, {
      headers: {
        Authorization: `Bearer ${token}`, // Ajoute le token d'authentification dans l'en-tête
      },
    });

    if (response.status === 401) return false; // Le token n'est pas valide
    if (!response.ok) {
      // Si la réponse n'est pas OK et n'est pas 401, il y a un problème avec la vérification de la session
      throw new Error("Impossible de verifier la session.");
    }

    return true; // Le token est valide
  } catch (error) {
    if (error instanceof Error) throw error; // Relance l'erreur si c'est une instance d'Error
    throw new Error("Impossible de joindre le serveur."); // Erreur lors de la tentative de connexion au serveur
  }
}
