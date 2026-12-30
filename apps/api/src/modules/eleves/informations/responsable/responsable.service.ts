import { Prisma } from "../../../../generated/prisma/client.js";
import { prisma } from "../../../../lib/prisma.js";
import {
  CreateResponsableInput,
  UpdateResponsableInput,
} from "./responsable.schema.js";

import bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";
import { Role } from "../../../../generated/prisma/enums.js";
import { envoyerInvitationParent } from "../../../../lib/email.service.js";

interface UserContext {
  schoolId: string | null;
  role: string;
}

export class ResponsableServiceError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ResponsableServiceError";
  }
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

const assertUserSchoolAccess = (user: UserContext, schoolId: string) => {
  if (user.role === "SUDO_ADMIN") return; // SUDO_ADMIN has access to all schools
  if (!user.schoolId) {
    throw new Error(
      "Accès refusé : L'utilisateur n'est pas associé à une école.",
    );
  }
  if (schoolId && user.schoolId !== schoolId) {
    throw new Error(
      "Accès refusé : L'utilisateur n'a pas accès à cette école.",
    );
  }
};

const validateElevesForAffiliation = async (
  client: Prisma.TransactionClient,
  eleveIds: string[],
  schoolId: string,
  excludeResponsableId?: string,
) => {
  const uniqueIds = [...new Set(eleveIds)]; // Remove duplicates

  const eleves = await client.eleve.findMany({
    where: { id: { in: uniqueIds }, deletedAt: null }, // Ensure we only fetch non-deleted students
    select: {
      id: true,
      nom: true,
      prenom: true,
      schoolId: true,
      isRelationContact: true, // correspond à "isResponsable"
      // 1. On utilise le bon nom de champ Prisma
      responsableId: true, // This will help us check if the student is already affiliated with a responsable
    },
  });

  if (eleves.length !== uniqueIds.length) {
    throw new Error(
      "Un ou plusieurs élèves sont introuvables ou ont été supprimés.",
    );
  }

  for (const eleve of eleves) {
    if (eleve.schoolId !== schoolId) {
      throw new Error(
        `Accès refusé: L'élève ${eleve.nom} ${eleve.prenom} n'appartient pas à l'école cible.`,
      );
    }

    // 2. On vérifie si l'élève a un responsableId différent de celui qu'on veut exclure
    const hasResponsable = Boolean(
      eleve.responsableId && eleve.responsableId !== excludeResponsableId,
    );

    if (eleve.isRelationContact && hasResponsable) {
      throw new Error(
        `L'élève ${eleve.nom} ${eleve.prenom} est déjà affilié à un responsable. Un élève ne peut avoir qu'un seul responsable.`,
      );
    }
  }

  return eleves;
};

export class ResponsableService {
  /**
   * Liste des responsables de l'école courante
   */
  static async getResponsablesBySchool(user: UserContext) {
    const isSudoAdmin = user.role === "SUDO_ADMIN";

    if (!isSudoAdmin && !user.schoolId) {
      return []; // If the user is not a SUDO_ADMIN and has no associated school, return an empty array
    }

    return prisma.parent.findMany({
      where: isSudoAdmin ? {} : { schoolId: user.schoolId! }, // If SUDO_ADMIN, fetch all; otherwise, filter by user's schoolId
      include: {
        affiliations: {
          where: { eleve: { deletedAt: null } },
          include: {
            eleve: {
              select: {
                id: true,
                nom: true,
                prenom: true,
                matricule: true,
              },
            },
          },
          orderBy: { createdAt: "desc" }, // Order affiliations by creation date, most recent first
        },
        parentInvitation: {
          select: { emailSentAt: true, expiredAt: true, usedAt: true },
        },
      },
    });
  }

  /**
   * Récupère un responsable par son Id, avec la liste de ses élèves affiliés
   */
  static async getResponsableById(responsableId: string, user: UserContext) {
    const responsable = await prisma.parent.findUnique({
      where: { id: responsableId },
      include: {
        affiliations: {
          include: {
            eleve: {
              select: {
                id: true,
                nom: true,
                prenom: true,
                matricule: true,
              },
            },
          },
        },
        parentInvitation: {
          select: { emailSentAt: true, expiredAt: true, usedAt: true },
        },
      },
    });

    if (!responsable) {
      throw new Error("Responsable non trouvé");
    }

    assertUserSchoolAccess(user, responsable.schoolId); // Ensure the user has access to the school of the responsable

    return responsable;
  }

  /**
   * Créer un responsable (parent ou tuteur) et l'affilier à un ou plusieurs élèves existants
   */
  static async createResponsable(
    data: CreateResponsableInput,
    user: UserContext,
  ) {
    if (user.role !== "SUDO_ADMIN" && user.role !== "ADMIN") {
      throw new Error(
        "Accès refusé : Seuls les administrateurs peuvent créer un responsable.",
      );
    }

    if (!user.schoolId) {
      throw new Error(
        "Accès refusé : L'utilisateur n'est pas associé à une école.",
      );
    }

    const schoolId = user.schoolId;
    const email = data.email.trim().toLowerCase(); // Normalize the email to lowercase for consistency and uniqueness check

    const token = randomBytes(32).toString("base64url");
    const tokenHash = hashToken(token);
    const expiredAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const responsable = await prisma.$transaction(async (tx) => {
      await validateElevesForAffiliation(tx, data.eleveIds, schoolId);

      const compteExistant = await tx.user.findFirst({
        where: { email: { equals: email, mode: "insensitive" } },
        select: { id: true },
      }); // Check if an account with the same email already exists

      if (compteExistant) {
        // If an account with the same email already exists, throw an error
        throw new ResponsableServiceError(
          "Cette adresse email est déjà utilisée par un compte.",
          409,
        );
      }

      const createdResponsable = await tx.parent.create({
        data: {
          nom: data.nom,
          prenom: data.prenom,
          type: data.type,
          schoolId,
          email: email, // Use the normalized email for consistency and uniqueness check
          telephone: data.telephone ?? undefined,
          adresse: data.adresse ?? undefined,
        },
      });

      // Crée les affiliations entre le responsable et les élèves spécifiés
      await tx.responsableEleve.createMany({
        data: data.eleveIds.map((eleveId) => ({
          responsableId: createdResponsable.id,
          eleveId,
        })),
        skipDuplicates: true,
      });

      // Met à jour le champ `responsableId` des élèves affiliés si ce n'est pas déjà défini
      await tx.eleve.updateMany({
        where: {
          id: { in: data.eleveIds },
          schoolId,
          deletedAt: null,
          responsableId: null,
        },
        data: { responsableId: createdResponsable.id },
      });

      // Le premier élève affilié devient le parent principal si non défini
      const firstEleve = await tx.eleve.findUnique({
        where: { id: data.eleveIds[0] },
        select: { parentId: true },
      });

      if (firstEleve && !firstEleve.parentId) {
        await tx.eleve.update({
          where: { id: data.eleveIds[0] },
          data: { parentId: createdResponsable.id },
        });
      }

      await tx.parentInvitation.create({
        data: { parentId: createdResponsable.id, tokenHash, expiredAt },
      });

      return createdResponsable;
    });

    try {
      await envoyerInvitationParent({
        to: email,
        nom: `${responsable.prenom} ${responsable.nom}`,
        token,
      });

      await prisma.parentInvitation.update({
        where: { parentId: responsable.id },
        data: { emailSentAt: new Date() },
      });

      return { ...responsable, invitationEnvoyee: true };
    } catch (error) {
      console.error("Échec de l'envoi de l'invitation responsable", {
        parentId: responsable.id,
        error,
      });

      return { ...responsable, invitationEnvoyee: false };
    }
  }

  /**
   * Met à jour les coordonnées d'un responsable
   */
  static async updateResponsable(
    responsableId: string,
    data: UpdateResponsableInput,
    user: UserContext,
  ) {
    const exisitingResponsable = await prisma.parent.findUnique({
      where: { id: responsableId },
      select: { schoolId: true, email: true },
    });

    if (!exisitingResponsable) {
      throw new Error("Responsable non trouvé");
    }

    assertUserSchoolAccess(user, exisitingResponsable.schoolId); // Ensure the user has access to the school of the responsable

    const emailModifie =
      data.email !== undefined &&
      data.email !== exisitingResponsable.email?.trim().toLowerCase();

    return prisma.$transaction(async (tx) => {
      // Le lien envoyé à l'ancienne adresse ne doit plus permettre d'activer le compte
      if (emailModifie) {
        await tx.parentInvitation.deleteMany({
          where: { parentId: responsableId, usedAt: null },
        });
      }

      return tx.parent.update({
        where: { id: responsableId },
        data: {
          ...(data.nom !== undefined && { nom: data.nom }),
          ...(data.prenom !== undefined && { prenom: data.prenom }),
          ...(data.type !== undefined && { type: data.type }),
          ...(data.email !== undefined && { email: data.email }),
          ...(data.telephone !== undefined && { telephone: data.telephone }),
          ...(data.adresse !== undefined && { adresse: data.adresse }),
        },
      });
    });
  }

  /**
   * Affilie des élèves supplémetaires à un responsable existant
   */
  static async affilierEleves(
    responsableId: string,
    eleveIds: string[],
    user: UserContext,
  ) {
    const resoponsable = await prisma.parent.findUnique({
      where: { id: responsableId },
      select: { schoolId: true },
    });

    if (!resoponsable) {
      throw new Error("Responsable non trouvé");
    }

    assertUserSchoolAccess(user, resoponsable.schoolId); // Ensure the user has access to the school of the responsable

    // Affilie les élèves au responsable dans une transaction pour garantir la cohérence des données
    await prisma.$transaction(async (tx) => {
      await validateElevesForAffiliation(
        tx,
        eleveIds,
        resoponsable.schoolId,
        responsableId,
      );

      // Crée les affiliations entre le responsable et les élèves
      await tx.responsableEleve.createMany({
        data: eleveIds.map((eleveId) => ({ responsableId, eleveId })),
        skipDuplicates: true, // Skip if the affiliation already exists
      });

      // Met à jour les élèves pour leur attribuer le responsable si ce n'était pas déjà fait
      await tx.eleve.updateMany({
        where: {
          id: { in: eleveIds },
          schoolId: resoponsable.schoolId,
          deletedAt: null,
          responsableId: null,
        },
        data: { responsableId },
      });
    });

    return this.getResponsableById(responsableId, user); // Return the updated responsable with affiliations
  }

  /**
   * Retire l'affiliation d'un élève pour un responsable donné
   */
  static async retirerAffiliation(
    responsableId: string,
    eleveId: string,
    user: UserContext,
  ) {
    const responsable = await prisma.parent.findUnique({
      where: { id: responsableId },
      select: { schoolId: true },
    });

    if (!responsable) {
      throw new Error("Responsable non trouvé");
    }

    // Vérifie que l'utilisateur a accès à l'école du responsable avant de retirer l'affiliation
    assertUserSchoolAccess(user, responsable.schoolId); // Ensure the user has acces to the school

    // Retire l'affiliation de l'élève pour ce responsable et met à jour le parent principal si nécessaire
    await prisma.$transaction(async (tx) => {
      // Verrouille l'élève : une affiliation concurrente attend (clé étrangère),
      // et la recherche du successeur voit celles déjà validées
      await tx.$queryRaw`SELECT "id" FROM "Eleve" WHERE "id" = ${eleveId} FOR UPDATE`;

      await tx.responsableEleve.deleteMany({
        where: { responsableId, eleveId },
      });

      // Détache le parent principal si c'était celui-ci
      await tx.eleve.updateMany({
        where: { id: eleveId, parentId: responsableId },
        data: { parentId: null },
      });

      // S'il reste un autre responsable affilié, il prend le relais
      const suivant = await tx.responsableEleve.findFirst({
        where: { eleveId },
        orderBy: { createdAt: "asc" },
        select: { responsableId: true },
      });

      // Met à jour le responsable principal de l'élève si nécessaire
      await tx.eleve.updateMany({
        where: { id: eleveId, responsableId },
        data: { responsableId: suivant?.responsableId ?? null },
      });
    });
  }

  /**
   * Supprime un responsable (retire toutes ses affiliations)
   */
  static async deleteResponsable(responsableId: string, user: UserContext) {
    const existingResponsable = await prisma.parent.findUnique({
      where: { id: responsableId },
      select: { schoolId: true },
    });
    if (!existingResponsable) {
      throw new Error("Responsable non trouvé");
    }

    assertUserSchoolAccess(user, existingResponsable.schoolId); // Ensure the user has access to the school of the responsable

    await prisma.eleve.updateMany({
      where: { parentId: responsableId },
      data: { parentId: null },
    });

    return prisma.parent.delete({
      where: { id: responsableId },
    });
  }

  /**
   * Active le compte d'un responsable à partir d'un token d'activation et d'un mot de passe
   * @param token Le token d'activation reçu par email
   * @param password Le mot de passe choisi pour le compte
   * @returns Le compte utilisateur créé
   */
  static async activerCompte(token: string, password: string) {
    if (Buffer.byteLength(password, "utf8") > 72) {
      throw new ResponsableServiceError(
        "Le mot de passe ne peut pas dépasser 72 octets.",
        400,
      );
    }

    const tokenHash = hashToken(token);
    const now = new Date();
    const hashedPassword = await bcrypt.hash(password, 12);

    return prisma.$transaction(async (tx) => {
      const invitation = await tx.parentInvitation.findUnique({
        where: { tokenHash },
        include: { parent: true },
      });

      if (!invitation || invitation.usedAt) {
        throw new ResponsableServiceError(
          "Lien d’activation invalide ou déjà utilisé.",
          400,
        );
      }

      if (invitation.expiredAt <= now) {
        throw new ResponsableServiceError(
          "Le lien d’activation a expiré.",
          410,
        );
      }

      if (invitation.parent.userId || !invitation.parent.email) {
        throw new ResponsableServiceError(
          "Ce responsable ne peut pas être activé avec cette invitation.",
          409,
        );
      }

      const compteExistant = await tx.user.findFirst({
        where: {
          email: {
            equals: invitation.parent.email,
            mode: "insensitive",
          },
        },
        select: { id: true },
      });

      if (compteExistant) {
        throw new ResponsableServiceError(
          "Cette adresse email est déjà associée à un compte.",
          409,
        );
      }

      const reservee = await tx.parentInvitation.updateMany({
        where: {
          id: invitation.id,
          tokenHash,
          usedAt: null,
          expiredAt: { gt: now },
        },
        data: { usedAt: now },
      });

      if (reservee.count !== 1) {
        throw new ResponsableServiceError(
          "Lien d’activation invalide ou déjà utilisé.",
          400,
        );
      }

      const compte = await tx.user.create({
        data: {
          email: invitation.parent.email.toLowerCase(),
          password: hashedPassword,
          nom: invitation.parent.nom,
          prenom: invitation.parent.prenom,
          role: Role.PARENT,
          schoolId: invitation.parent.schoolId,
        },
        select: { id: true, email: true, nom: true, prenom: true },
      });

      await tx.parent.update({
        where: { id: invitation.parentId },
        data: { userId: compte.id },
      });

      return compte;
    });
  }

  /**
   * Renvoyer l'invitation pour un responsable donné.
   * @param responsableId L'identifiant du responsable pour lequel renvoyer l'invitation.
   * @param user L'utilisateur effectuant l'action (doit être ADMIN ou SUDO_ADMIN).
   * @returns Un objet indiquant si l'invitation a été envoyée avec succès.
   */
  static async renvoyerInvitation(responsableId: string, user: UserContext) {
    if (user.role !== "ADMIN" && user.role !== "SUDO_ADMIN") {
      throw new ResponsableServiceError("Accès refusé.", 403);
    }

    const responsable = await prisma.parent.findFirst({
      where: {
        id: responsableId,
        ...(user.role === "SUDO_ADMIN"
          ? {}
          : { schoolId: user.schoolId ?? "" }),
      },
    });

    if (!responsable) {
      throw new ResponsableServiceError("Responsable non trouvé.", 404);
    }

    if (responsable.userId) {
      throw new ResponsableServiceError(
        "Ce responsable a déjà activé son compte.",
        409,
      );
    }

    if (!responsable.email) {
      throw new ResponsableServiceError(
        "Aucune adresse email n'est associée à ce responsable.",
        422,
      );
    }

    const compteExistant = await prisma.user.findFirst({
      where: {
        email: { equals: responsable.email, mode: "insensitive" },
      },
      select: { id: true },
    });

    if (compteExistant) {
      throw new ResponsableServiceError(
        "Cette adresse email est déjà associée à un compte.",
        409,
      );
    }

    const token = randomBytes(32).toString("base64url");
    const tokenHash = hashToken(token);
    const expiredAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.parentInvitation.upsert({
      where: { parentId: responsable.id },
      create: {
        parentId: responsable.id,
        tokenHash,
        expiredAt,
      },
      update: {
        tokenHash,
        expiredAt,
        emailSentAt: null,
        usedAt: null,
      },
    });

    try {
      await envoyerInvitationParent({
        to: responsable.email,
        nom: `${responsable.prenom} ${responsable.nom}`,
        token,
      });

      await prisma.parentInvitation.updateMany({
        where: { parentId: responsable.id, tokenHash },
        data: { emailSentAt: new Date() },
      });
    } catch (error) {
      console.error("Échec du renvoi de l'invitation responsable", {
        parentId: responsable.id,
        error,
      });

      throw new ResponsableServiceError(
        "Impossible d'envoyer l'invitation. Réessayez plus tard.",
        502,
      );
    }

    return { invitationEnvoyee: true };
  }
}
