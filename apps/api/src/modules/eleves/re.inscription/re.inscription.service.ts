import { prisma } from "../../../lib/prisma.js"; // Ajuste le chemin selon ton projet
import { z } from "zod";
import { inscriptionSchema } from "./re.inscription.schema.js";
import { allocateMatricule } from "../matricule.js";

interface UserContext {
  schoolId: string | null;
  role: string;
}

export class InscriptionService {
  /**
   * FLUX 1 : Inscription d'un nouvel élève
   */
  // [REVIEW FIX] : Remplacement du type 'any' par z.infer<typeof inscriptionSchema> pour la sécurité du typage
  async inscrireNouvelEleve(
    data: z.infer<typeof inscriptionSchema>,
    targetSchoolId: string,
    currentUser: UserContext,
  ) {
    const userRole = currentUser.role.toUpperCase();

    if (userRole !== "ADMIN" && userRole !== "SUDO_ADMIN") {
      throw new Error("UNAUTHORIZED");
    }

    // [REVIEW FIX] : Validation centralisée de l'existence et de l'appartenance de la classe à l'école cible
    const classeCible = await prisma.classe.findUnique({
      where: { id: data.classeId },
      select: { schoolId: true },
    });
    if (!classeCible) {
      throw new Error("CLASSE_NOT_FOUND");
    }
    if (classeCible.schoolId !== targetSchoolId) {
      throw new Error("INVALID_CLASSE_SCHOOL_MISMATCH");
    }

    return await prisma.$transaction(async (tx) => {
      const matricule = await allocateMatricule(tx, targetSchoolId);

      return tx.eleve.create({
        data: {
          matricule,
          nom: data.nom,
          prenom: data.prenom,
          dateNaissance: data.dateNaissance ? new Date(data.dateNaissance) : null,
          classeId: data.classeId,
          schoolId: targetSchoolId,
        },
      });
    });
  }

  /**
   * FLUX 2 : Liaison / Réinscription / Transfert d'un élève existant
   */
  async reinscrireEleveExistant(
    eleveId: string,
    classeId: string,
    targetSchoolId: string,
    currentUser: UserContext,
  ) {
    const userRole = currentUser.role.toUpperCase();

    // [REVIEW FIX] : Validation centralisée de l'existence et de l'appartenance de la classe à l'école cible avant update
    const classeCible = await prisma.classe.findUnique({
      where: { id: classeId },
      select: { schoolId: true },
    });
    if (!classeCible) {
      throw new Error("CLASSE_NOT_FOUND");
    }
    if (classeCible.schoolId !== targetSchoolId) {
      throw new Error("INVALID_CLASSE_SCHOOL_MISMATCH");
    }

    return await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT id FROM "Eleve" WHERE id = ${eleveId} FOR UPDATE`;
      const eleve = await tx.eleve.findUnique({ where: { id: eleveId } });
      if (!eleve) throw new Error("ELEVE_NOT_FOUND");
      if (
        userRole !== "SUDO_ADMIN" &&
        (eleve.schoolId !== currentUser.schoolId || targetSchoolId !== currentUser.schoolId)
      ) {
        throw new Error("UNAUTHORIZED_SCHOOL_TRANSFER");
      }
      if (eleve.classeId === classeId && eleve.schoolId === targetSchoolId) {
        throw new Error("ALREADY_ENROLLED_IN_CLASS");
      }

      const matricule = eleve.schoolId === targetSchoolId
        ? eleve.matricule
        : await allocateMatricule(tx, targetSchoolId);

      return tx.eleve.update({
        where: { id: eleveId },
        data: { classeId, schoolId: targetSchoolId, matricule },
        include: { classe: true },
      });
    });
  }
}
