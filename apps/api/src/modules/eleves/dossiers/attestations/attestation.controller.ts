import fs from "fs/promises";

import { Request, Response } from "express";
import { AttestationError, AttestationService } from "./attestation.service.js";
import { ZodError } from "zod";
import {
  attestationParamsSchema,
  configAttestationSchema,
  eleveAttestationParamsSchema,
  generateAttestationSchema,
} from "./attestation.schema.js";
import path from "node:path";

/**
 * Récupère le contexte utilisateur à partir de la requête Express
 * @param req La requête Express
 * @returns Le contexte utilisateur contenant l'identifiant, le rôle et l'identifiant de l'école
 * @throws AttestationError si l'utilisateur n'est pas authentifié
 */
function contexteUtilisateur(req: Request) {
  if (!req.user) {
    throw new AttestationError("Utilisateur non authentifié", 401);
  }

  return {
    id: req.user.id,
    role: req.user.role,
    schoolId: req.user.schoolId ?? null,
  };
}

/**
 * Convertit une valeur en chaîne de caractères
 * @param value La valeur à convertir
 * @returns La valeur sous forme de chaîne de caractères
 * @throws AttestationError si la valeur est un tableau
 */
function parametreString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    throw new AttestationError("Identifiant invalide", 400);
  }

  return value ?? ""; // Retourne la valeur si elle est définie, sinon une chaîne vide
}

/**
 * Gère les erreurs et envoie une réponse appropriée au client
 * @param res La réponse Express
 * @param error L'erreur à gérer
 * @returns Une réponse HTTP avec le statut et le message d'erreur appropriés
 */
function repondreErreur(res: Response, error: unknown) {
  if (error instanceof ZodError) {
    return res.status(400).json({ error: error.issues });
  }
  if (error instanceof AttestationError) {
    return res.status(error.status).json({ error: error.message });
  }

  console.error("Erreur du module attesations :", error);
  return res.status(500).json({
    error: "Une erreur est survenue lors de la gestion des attestations.",
  });
}

export const getConfigAttestation = async (req: Request, res: Response) => {
  try {
    return res.json(
      await AttestationService.getConfig(contexteUtilisateur(req)),
    );
  } catch (error) {
    return repondreErreur(res, error);
  }
};

export const updateConfigAttestation = async (req: Request, res: Response) => {
  try {
    const input = configAttestationSchema.parse(req.body); // Valide et parse le corps de la requête selon le schéma
    const data = await AttestationService.updateConfig(
      input,
      contexteUtilisateur(req),
    );

    return res.status(200).json(data);
  } catch (error) {
    return repondreErreur(res, error);
  }
};

export const generateAttestation = async (req: Request, res: Response) => {
  try {
    const eleveId = eleveAttestationParamsSchema.parse({
      eleveId: parametreString(req.params.eleveId),
    }).eleveId;
    const input = generateAttestationSchema.parse(req.body);

    const attestation = await AttestationService.generate(
      eleveId,
      input,
      contexteUtilisateur(req),
    );

    if (!attestation.pdfPath) {
      throw new AttestationError("Fichier PDF introuvable", 404);
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${attestation.pdfNom}"`,
    );

    return res.sendFile(path.resolve(attestation.pdfPath), {
      dotfiles: "deny",
    });
  } catch (error) {
    return repondreErreur(res, error);
  }
};

export const listerAttestation = async (req: Request, res: Response) => {
  try {
    const eleveId = eleveAttestationParamsSchema.parse({
      eleveId: parametreString(req.params.eleveId),
    }).eleveId;

    const data = await AttestationService.lister(
      eleveId,
      contexteUtilisateur(req),
    );

    return res.status(200).json(data);
  } catch (error) {
    return repondreErreur(res, error);
  }
};

export const telechargerAttestation = async (req: Request, res: Response) => {
  try {
    const attestationId = attestationParamsSchema.parse({
      attestationId: parametreString(req.params.attestationId),
    }).attestationId;

    const attestation = await AttestationService.getAttestationById(
      attestationId,
      contexteUtilisateur(req),
    );

    if (!attestation) {
      throw new AttestationError("Attestation introuvable", 404);
    }
    if (!attestation.pdfPath) {
      throw new AttestationError("Fichier PDF introuvable", 404);
    }

    await fs.access(attestation.pdfPath);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${attestation.pdfNom}"`,
    );
    return res.sendFile(path.resolve(attestation.pdfPath), {
      dotfiles: "deny",
    });
  } catch (error) {
    return repondreErreur(res, error);
  }
};
