import type {
  AnnonceGestion,
  CibleAnnonce,
  RoleDestinataire,
  StatutAnnonce,
  TypeAnnonce,
} from "../types/annonce.types";

export const TYPE_LABELS: Record<TypeAnnonce, string> = {
  ANNONCE: "Annonce",
  CIRCULAIRE: "Circulaire",
};

export const STATUT_LABELS: Record<StatutAnnonce, string> = {
  BROUILLON: "Brouillon",
  PROGRAMMEE: "Programmée",
  PUBLIEE: "Publiée",
  ARCHIVEE: "Archivée",
};

export const STATUT_BADGE: Record<StatutAnnonce, string> = {
  BROUILLON: "badge-ghost",
  PROGRAMMEE: "badge-info",
  PUBLIEE: "badge-success",
  ARCHIVEE: "badge-neutral",
};

export const CIBLE_LABELS: Record<CibleAnnonce, string> = {
  ECOLE: "Toute l'école",
  ROLES: "Par rôle",
  CLASSES: "Par classe",
};

export const ROLE_LABELS: Record<string, string> = {
  SUDO_ADMIN: "Super admin",
  ADMIN: "Administrateur",
  USER: "Utilisateur",
  PROF: "Professeur",
  ELEVE: "Élève",
  PARENT: "Parent",
};

export const ROLES_PAR_ROLE: RoleDestinataire[] = [
  "ADMIN",
  "USER",
  "PROF",
  "ELEVE",
  "PARENT",
];
export const ROLES_PAR_CLASSE: RoleDestinataire[] = ["PARENT", "PROF", "ELEVE"];

/**
 * Formate une date en chaîne lisible pour l'utilisateur
 * @param value La valeur à formater
 * @returns La valeur formatée en chaîne lisible ou "—" si nulle
 */
export function formatDateTime(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Valeur d'un <input type="datetime-local"> (heure locale)
export function toInputValue(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Formate la valeur d'un input de type "datetime-local" en ISO ou null
 * @param value La valeur de l'input de type "datetime-local"
 * @param original La date initiale, si elle existe
 * @param modifie Indique si l'utilisateur a modifié le champ
 * @returns La valeur au format ISO ou null si vide
 */
export function fromInputValue(
  value: string,
  original: string | null,
  modifie: boolean,
): string | null {
  if (!modifie) return original;
  return value ? new Date(value).toISOString() : null;
}

/**
 * Décrit la cible d'une annonce
 * @param annonce L'annonce dont on veut décrire la cible
 * @returns Une chaîne décrivant la cible de l'annonce
 */
export function describeCible(
  annonce: Pick<AnnonceGestion, "cible" | "roles" | "classeIds">,
): string {
  if (annonce.cible === "ECOLE") return "Toute l'école";

  const roles = annonce.roles.map((role) => ROLE_LABELS[role]).join(", ");
  if (annonce.cible === "ROLES") return roles;

  const count = annonce.classeIds.length;
  return `${count} classe${count > 1 ? "s" : ""} · ${roles}`;
}

/**
 * Décrit les dates de publication et d'expiration d'une annonce
 * @param annonce L'annonce dont on veut décrire les dates de publication et d'expiration
 * @returns Une chaîne décrivant les dates de l'annonce
 */
export function describeDates(annonce: AnnonceGestion): string {
  switch (annonce.statut) {
    case "BROUILLON":
      return `Créée le ${formatDateTime(annonce.createdAt)}`;
    case "PROGRAMMEE":
      return `Programmée pour le ${formatDateTime(annonce.publieLe)}`;
    default: {
      const publiee = `Publiée le ${formatDateTime(annonce.publieLe)}`;
      return annonce.expireLe
        ? `${publiee} · expire le ${formatDateTime(annonce.expireLe)}`
        : publiee;
    }
  }
}
