import z from "zod";
import { TypeResponsable } from "../../../../generated/prisma/enums.js";

export const typeResponsableEnum = z.enum([
  TypeResponsable.PARENT,
  TypeResponsable.TUTEUR,
]);

// Un responsable est créé avec au moins un élève à affilier
export const createResponsableSchema = z.object({
  nom: z
    .string()
    .trim()
    .min(1, "Le nom est requis")
    .max(100, "Le nom ne peut pas dépasser 100 caractères"),
  prenom: z
    .string()
    .trim()
    .min(1, "Le prénom est requis")
    .max(100, "Le prénom ne peut pas dépasser 100 caractères"),
  type: typeResponsableEnum.default("PARENT"),
  email: z.string().trim().toLowerCase().email("Un email valide est requis"), // L'email doit être valide et est requis
  telephone: z.string().trim().max(30).nullish(),
  adresse: z.string().trim().max(250).nullish(),
  eleveIds: z
    .array(z.string().uuid("ID élève invalide"))
    .min(1, "Au moins un élève doit être associé au responsable"),
});

export const updateResponsableSchema = createResponsableSchema
  .omit({ eleveIds: true }) // On ne peut pas mettre à jour les affiliations via ce schéma, elles sont gérées séparément
  .partial() // Toutes les propriétés sont optionnelles pour la mise à jour
  .extend({ type: typeResponsableEnum.optional() }); // Le type peut être mis à jour mais reste optionnel

export const affilierEleveSchema = z.object({
  eleveIds: z
    .array(z.string().uuid("ID élève invalide"))
    .min(1, "Au moins un élève doit être associé au responsable"),
});

export const activationResponsableSchema = z.object({
  token: z.string().min(1),
  password: z
    .string()
    .min(12, "Le mot de passe doit contenir au moins 12 caractères")
    .max(72),
});

export type CreateResponsableInput = z.infer<typeof createResponsableSchema>;
export type UpdateResponsableInput = z.infer<typeof updateResponsableSchema>;
export type AffilierEleveInput = z.infer<typeof affilierEleveSchema>;
