import type { Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import {
  enregistrerSignature,
  SignatureConflictError,
  SignatureInvalideError,
  SignatureMigrationError,
  singatureToDataUrl,
  supprimerSignature,
} from "../services/singature.service.js";

// GET /api/signature -------------------------------

/**
 * Retourne la signature de l'utilisateur connecté.
 * Accès: ADMIN, SUDO_ADMIN, PROF
 */
export const getMySignature = async (req: Request, res: Response) => {
  try {
    const signature = await prisma.signature.findUnique({
      where: { userId: req.user!.id },
    });

    if (!signature) {
      return res.status(404).json({ message: "Signature non trouvée." });
    }

    res.status(200).json(signature);
  } catch (err) {
    console.error("Erreur lors de la récupération de la signature:", err);
    res.status(500).json({
      message: "Erreur serveur lors de la récupération de la signature",
    });
  }
};

// POST /api/signature -------------------------------
/**
 * Upload une nouvelle signature pour l'utilisateur connecté.
 * Accès: ADMIN, SUDO_ADMIN, PROF
 * @param req Requête HTTP contenant le fichier de signature.
 * @param res Réponse HTTP.
 * @returns La signature enregistrée ou un message d'erreur.
 */
export const uploadSignature = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Aucun fichier de signature fourni.",
      });
    }

    const signature = await enregistrerSignature(req.user!.id, req.file);
    return res.status(200).json(signature);
  } catch (error) {
    if (error instanceof SignatureInvalideError) {
      return res.status(400).json({ message: error.message });
    }

    if (error instanceof SignatureConflictError) {
      return res.status(409).json({ message: error.message });
    }

    console.error("Erreur lors de l'upload de la signature :", error);
    return res.status(500).json({
      message: "Erreur serveur lors de l'upload de la signature.",
    });
  }
};

/**
 * Supprime la signature de l'utilisateur connecté.
 * Accès: ADMIN, SUDO_ADMIN, PROF
 * @param req Requête HTTP de l'utilisateur connecté.
 * @param res Réponse HTTP.
 * @returns Statut de la suppression ou message d'erreur.
 */
export const deleteSignature = async (req: Request, res: Response) => {
  try {
    const supprimee = await supprimerSignature(req.user!.id);

    if (!supprimee) {
      return res.status(404).json({
        message: "Aucune signature à supprimer.",
      });
    }

    return res.status(204).send();
  } catch (error) {
    if (error instanceof SignatureConflictError) {
      return res.status(409).json({ message: error.message });
    }

    console.error("Erreur lors de la suppression de la signature :", error);
    return res.status(500).json({
      message: "Erreur serveur lors de la suppression de la signature.",
    });
  }
};

/**
 * Récupère la signature d'un utilisateur en base64.
 * Accès: ADMIN, SUDO_ADMIN, PROF
 * @param req Requête HTTP contenant l'ID de l'utilisateur cible.
 * @param res Réponse HTTP.
 * @returns La signature en base64 ou un message d'erreur.
 */
export const getSignatureBase64 = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params as { userId: string };
    const requester = req.user!;

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, schoolId: true },
    });

    if (!targetUser) {
      return res.status(404).json({ message: "Utilisateur introuvable." });
    }

    const sameSchool =
      requester.role === "SUDO_ADMIN" ||
      (requester.schoolId && requester.schoolId === targetUser.schoolId);

    if (!sameSchool) {
      return res.status(403).json({
        message: "Accès refusé : cette signature appartient à une autre école.",
      });
    }

    const signature = await prisma.signature.findUnique({
      where: { userId },
    });

    if (!signature) {
      return res.status(404).json({ message: "Signature introuvable." });
    }

    const dataUrl = await singatureToDataUrl(
      signature.filePath,
      signature.mimeType,
    );

    res.set("Cache-Control", "no-store");
    return res.status(200).json({ dataUrl, mimeType: signature.mimeType });
  } catch (error) {
    if (error instanceof SignatureMigrationError) {
      return res.status(409).json({ message: error.message });
    }

    console.error("Erreur lors de la récupération de la signature :", error);
    return res.status(500).json({
      message: "Erreur serveur lors de la récupération de la signature.",
    });
  }
};
