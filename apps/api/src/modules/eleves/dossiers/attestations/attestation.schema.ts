import z from "zod";

export const eleveAttestationParamsSchema = z.object({
  eleveId: z.string().uuid("Identifiant de l'élève invalide"),
});

export const attestationParamsSchema = z.object({
  attestationId: z.string().uuid("Identifiant de l'attestation invalide"),
});

export const configAttestationSchema = z.object({
  titre: z.string().trim().min(2).max(150).optional(),
  introduction: z.string().trim().min(10).max(4000),
  classeAffiche: z.boolean().optional(),
  dateNaissance: z.boolean().optional(),
  lieuNaissance: z.boolean().optional(),
  matricule: z.boolean().optional(),
  periodeAffiche: z.boolean().optional(),
  mentionSignature: z.boolean().optional(),
  mentionDirecteur: z.boolean().optional(),
  piedPage: z.string().trim().max(2000).nullable().optional(),
  formatPDF: z.enum(["A4", "A5", "LETTER"]).optional(),
  orientationPDF: z.enum(["portrait", "landscape"]).optional(),
});

export const generateAttestationSchema = z.object({
  anneeScolaire: z
    .string()
    .regex(/^\d{4}-\d{4}$/, "Format attendu : AAAA-AAAA"),
  periode: z.string().trim().min(1).max(100).nullable().optional(),
  titrePersonnalise: z.string().trim().min(2).max(150).nullable().optional(),
  noteExplicative: z.string().trim().max(2000).nullable().optional(),
});

export type ConfigAttestationInput = z.infer<typeof configAttestationSchema>;
