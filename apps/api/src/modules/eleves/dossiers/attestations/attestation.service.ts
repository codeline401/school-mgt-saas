import fs from "node:fs/promises";
import path from "path";
import { Prisma } from "../../../../generated/prisma/client.js";
import { pdfGenerator } from "../../../../lib/pdfGenerator.js";
import { prisma } from "../../../../lib/prisma.js";
import { templateEngine } from "../../../../lib/templateEngine.js";
import {
  ConfigAttestationInput,
  configAttestationSchema,
  generateAttestationSchema,
} from "./attestation.schema.js";

type UserContext = {
  id: string;
  role: string;
  schoolId: string | null;
};

type ConfigInput = Omit<
  typeof configAttestationSchema extends never ? never : unknown,
  never
>;

type GenerateInput = Omit<
  typeof generateAttestationSchema extends never ? never : unknown,
  never
>;

export class AttestationError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "AttestationError";
  }
}

function requireSchool(user: UserContext): string {
  if (user.role === "SUDO_ADMIN") {
    throw new AttestationError(
      "Sélectionnez une école avant de générer une attestation.",
      403,
    );
  }
  if (!user.schoolId) {
    throw new AttestationError(
      "Vous devez appartenir à une école pour accéder aux attestations",
      403,
    );
  }

  return user.schoolId;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function numeroAttestation(): string {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `SCOL-${y}${m}${d}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`; //
}

export class AttestationService {
  /**
   * Récupère la configuration de l'attestation pour l'école de l'utilisateur.
   * @param user L'utilisateur pour lequel récupérer la configuration de l'attestation
   * @returns La configuration de l'attestation pour l'école de l'utilisateur
   */
  static async getConfig(user: UserContext) {
    const schoolId = requireSchool(user); // Voir si l'user à un schoolId (donc lié à une école)

    const config = await prisma.configAttestationScolarite.findFirst({
      where: { schoolId },
    });

    if (config) return config;

    return {
      titre: "CERTIFICAT DE SCOLARITÉ",
      introduction:
        "Le directeur soussigné certifie que l'élève mentionné ci-dessous est régulièrement inscrit dans notre établissement.",
      classeAffiche: true,
      dateNaissance: true,
      lieuNaissance: true,
      matricule: true,
      periodeAffiche: true,
      mentionSignature: true,
      mentionDirecteur: true,
      piedPage: null,
      formatPDF: "A4",
      orientationPDF: "portrait",
    };
  }

  /**
   * Met à jour la configuration de l'attestation pour l'école de l'utilisateur.
   * @param input Les nouvelles données de configuration
   * @param user L'utilisateur effectuant la mise à jour
   * @returns La configuration mise à jour de l'attestation
   */
  static async updateConfig(input: ConfigAttestationInput, user: UserContext) {
    const schoolId = requireSchool(user);

    const data: Prisma.ConfigAttestationScolariteUncheckedCreateInput = {
      schoolId,
      orientationPDF: "portrait",
      ...input,
    };

    return prisma.configAttestationScolarite.upsert({
      where: { schoolId }, // nécessite @unique sur schoolId dans schema.prisma
      create: data,
      update: input,
    });
  }

  /**
   * Génère l'attestation pour l'élève spécifié
   * @param eleveId L'identifiant de l'élève pour lequel générer l'attestation
   * @param input Les données nécessaires pour générer l'attestation
   * @param user L'utilisateur effectuant la génération de l'attestation
   * @returns Le fichier PDF généré de l'attestation
   */
  static async generate(
    eleveId: string,
    input: {
      anneeScolaire: string;
      periode?: string | null;
      titrePersonnalise?: string | null;
      noteExplicative?: string | null;
    },
    user: UserContext,
  ) {
    const schoolId = requireSchool(user); //

    const eleve = await prisma.eleve.findFirst({
      where: { id: eleveId, schoolId, deletedAt: null },
      include: {
        school: true,
        classe: true,
      },
    });

    if (!eleve) {
      throw new AttestationError(
        "Élève introuvable ou non associé à cette école",
        404,
      );
    }

    const config = await this.getConfig(user); //
    const numero = numeroAttestation(); //
    const dateGeneration = new Date(); //

    const hmtl = await templateEngine.compile("attestation-scolarite", {
      titre:
        input.titrePersonnalise ?? config.titre ?? "CERTIFICAT DE SCOLARITÉ",
      introduction: config.introduction,
      noteExplicative: input.noteExplicative ?? null,
      eleve: {
        nom: eleve.nom,
        prenom: eleve.prenom,
        matricule: eleve.matricule,
        dateNaissance: eleve.dateNaissance
          ? formatDate(eleve.dateNaissance)
          : null,
        lieuNaissance: eleve.lieuNaissance,
      },
      classe: config.classeAffiche ? (eleve.classe?.nom ?? null) : null,
      anneeScolaire: input.anneeScolaire,
      periode: config.periodeAffiche ? input.periode?.trim() || null : null,
      school: {
        nom: eleve.school.nom,
        adresse: eleve.school.adresse,
        telephone: eleve.school.telephone,
        logoUrl: eleve.school.logoUrl,
        numAutorisation: eleve.school.numAutorisation,
      },
      formatPDF: config.formatPDF,
      dateNaissanceAffichee: config.dateNaissance,
      lieuNaissanceAffichee: config.lieuNaissance,
      matriculeAffichee: config.matricule,
      mentionSignature: config.mentionSignature,
      mentionDirecteur: config.mentionDirecteur,
      piedPage: config.piedPage,
      dateGeneration: formatDate(dateGeneration),
      numero,
    });

    const pdf = await pdfGenerator.htmlToPdf(hmtl, {
      format: (config.formatPDF as "A5") ?? "A4",
      orientation:
        (config.orientationPDF as "portrait" | "landscape") ?? "portrait",
    });

    const dir = path.join(process.cwd(), "uploads", "attestations", schoolId);

    await fs.mkdir(dir, { recursive: true }); // Create the directory if it doesn't exist

    const pdfNom = `${crypto.randomUUID()}.pdf`;
    const pdfPath = path.join(dir, pdfNom);
    await fs.writeFile(pdfPath, pdf, { flag: "wx" });

    try {
      return await prisma.attestationScolarite.create({
        data: {
          schoolId,
          eleveId,
          createdById: user.id,
          numero,
          type: "Certificat de scolarité",
          anneeScolaire: input.anneeScolaire,
          periode: input.periode?.trim() || null,
          pdfNom,
          pdfPath,
          pdfMime: "application/pdf",
        },
      });
    } catch (error) {
      await fs.rm(pdfPath, { force: true }).catch(() => undefined);
      throw error;
    }
  }

  /**
   * Liste les attestations de scolarité d'un élève
   * @param eleveId L'identifiant de l'élève
   * @param user Le contexte de l'utilisateur effectuant la requête
   * @returns La liste des attestations de scolarité de l'élève
   */
  static async lister(eleveId: string, user: UserContext) {
    const schoolId = requireSchool(user); // Récupère l'identifiant de l'école de l'utilisateur

    return prisma.attestationScolarite.findMany({
      where: { eleveId, schoolId },
      include: {
        createdBy: {
          select: { id: true, nom: true, prenom: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  static async getAttestationById(attestationId: string, user: UserContext) {
    const schoolId = requireSchool(user); // Récupère l'identifiant de l'école de l'utilisateur

    return prisma.attestationScolarite.findFirst({
      where: { id: attestationId, schoolId },
      include: {
        createdBy: {
          select: { id: true, nom: true, prenom: true },
        },
      },
    });
  }
}
