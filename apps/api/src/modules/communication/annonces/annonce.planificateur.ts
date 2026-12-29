import { prisma } from "../../../lib/prisma.js";
import { AnnonceService } from "./annonce.service.js";

const INTERVALLE_MS = 60_000;
const LOT_MAX = 50;

let timer: NodeJS.Timeout | null = null;
let enCours = false;

/**
 * Publie les annonces programmées dont la date est atteinte
 * et archive celles qui ont expiré avant d'avoir été publiées.
 * Cette fonction est appelée périodiquement par le planificateur pour gérer les annonces programmées.
 * Elle met à jour le statut des annonces en fonction de leur date de publication et d'expiration.
 */
export async function publierAnnoncesProgrammees(): Promise<void> {
  const now = new Date();

  await prisma.annonce.updateMany({
    where: { statut: "PROGRAMMEE", expireLe: { lte: now } },
    data: { statut: "ARCHIVEE" },
  });

  const dues = await prisma.annonce.findMany({
    where: { statut: "PROGRAMMEE", publieLe: { lte: now } },
    select: { id: true },
    orderBy: { publieLe: "asc" },
    take: LOT_MAX,
  });

  for (const { id } of dues) {
    try {
      await AnnonceService.diffuser(id, { type: "planifiee" });
    } catch (error) {
      console.error(`Erreur lors de la publication de l'annonce ${id}`, error);
    }
  }
}

/**
 * Démarre le planificateur d'annonces qui publie périodiquement les annonces programmées.
 * @returns Rien
 */
export function demarrerPlanificateurAnnonces(): void {
  if (timer) return;

  timer = setInterval(async () => {
    if (enCours) return;
    enCours = true;

    try {
      await publierAnnoncesProgrammees();
    } catch (error) {
      console.error("Erreur du planificateur d'annonces", error);
    } finally {
      enCours = false;
    }
  }, INTERVALLE_MS);
}
