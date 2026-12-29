import z from "zod";

export const TypeAnnonceEnum = z.enum(["ANNONCE", "CIRCULAIRE"]);
export const StatutAnnonceEnum = z.enum([
  "BROUILLON",
  "PROGRAMMEE",
  "PUBLIEE",
  "ARCHIVEE",
]);
export const CibleAnnonceEnum = z.enum(["ECOLE", "ROLES", "CLASSES"]);
export const RoleDestinataireEnum = z.enum([
  "ADMIN",
  "USER",
  "PROF",
  "ELEVE",
  "PARENT",
]);

// Rôles atteignables via un ciblage par classe
const ROLES_PAR_CLASSE: string[] = ["PARENT", "PROF", "ELEVE"];

const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

const booleanQuery = z.enum(["true", "false"]).transform((v) => v === "true");

export const annonceParamsSchema = z.object({
  id: z.string().uuid("Identifiant d'annonce invalide"),
});

// Annonces reçues par l'utilisateur connecté
export const listMesAnnoncesQuerySchema = z.object({
  type: TypeAnnonceEnum.optional(),
  lu: booleanQuery.optional(),
  ...pagination,
});

// Gestion (ADMIN)
export const listGestionQuerySchema = z.object({
  type: TypeAnnonceEnum.optional(),
  statut: StatutAnnonceEnum.optional(),
  accuseRequis: booleanQuery.optional(), // Filtrer par accusé requis ou non
  ...pagination,
});

// Suivi des lectures (ADMIN)
export const suiviQuerySchema = z.object({
  lu: booleanQuery.optional(),
  ...pagination,
});

export const annonceSchema = z
  .object({
    type: TypeAnnonceEnum,
    titre: z
      .string()
      .trim()
      .min(3, "Le titre est trop court")
      .max(150, "Le titre ne peut pas dépasser 150 caractères"),
    contenu: z
      .string()
      .trim()
      .min(1, "Le contenu est requis")
      .max(10000, "Le contenu ne peut pas dépasser 10000 caractères"),
    cible: CibleAnnonceEnum,
    roles: z.array(RoleDestinataireEnum).default([]),
    classeIds: z.array(z.string().uuid()).default([]),
    accuseRequis: z.boolean().default(false),
    publieLe: z.coerce.date().nullable().optional(),
    expireLe: z.coerce.date().nullable().optional(),
    publier: z.boolean().default(false), // false : enregistre un brouillon
  })
  .superRefine((data, ctx) => {
    if (data.cible === "ROLES" && data.roles.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["roles"],
        message: "Sélectionnez au moins un rôle",
      });
    }

    if (data.cible === "CLASSES") {
      if (data.classeIds.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["classeIds"],
          message: "Sélectionnez au moins une classe",
        });
      }
      if (data.roles.some((role) => !ROLES_PAR_CLASSE.includes(role))) {
        ctx.addIssue({
          code: "custom",
          path: ["roles"],
          message:
            "Par classe, seuls les parents, professeurs et élèves sont possibles",
        });
      }
    }

    const debut = data.publieLe ?? new Date();
    if (data.expireLe && data.expireLe <= debut) {
      ctx.addIssue({
        code: "custom",
        path: ["expireLe"],
        message: "La date d'expiration doit être postérieure à la publication",
      });
    }
  });

export type AnnonceInput = z.infer<typeof annonceSchema>;
export type ListMesAnnoncesQuery = z.infer<typeof listMesAnnoncesQuerySchema>;
export type ListGestionQuery = z.infer<typeof listGestionQuerySchema>;
export type SuiviQuery = z.infer<typeof suiviQuerySchema>;
