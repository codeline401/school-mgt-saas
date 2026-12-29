/**
 * Formate une date de notification pour l'affichage à l'utilisateur
 * @param value La date à formater sous forme de chaîne
 * @returns La date formatée selon le format "fr-FR"
 */
export function formatNotificationDate(value: string): string {
  return new Date(value).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
