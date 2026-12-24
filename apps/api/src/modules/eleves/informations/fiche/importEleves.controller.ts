import type { Request, Response } from "express";
import { z } from "zod";
import { importerEleves, ImportSchemaNotReadyError } from "./importEleves.service.js";

const importBodySchema = z.object({
  eleves: z.array(z.unknown()).min(1).max(500),
});

export async function importElevesController(req: Request, res: Response) {
  const user = req.user;

  if (!user) {
    return res.status(401).json({ message: "Utilisateur non authentifié." });
  }

  if (!user.schoolId) {
    return res.status(400).json({
      message: "Aucune école n'est associée à cet utilisateur.",
    });
  }

  const parsed = importBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: "Le fichier doit contenir entre 1 et 500 élèves.",
      details: parsed.error.issues,
    });
  }

  try {
    const result = await importerEleves(parsed.data.eleves, {
      schoolId: user.schoolId,
      role: user.role,
    });
    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof ImportSchemaNotReadyError) {
      return res.status(503).json({ message: error.message });
    }
    console.error("Erreur lors de l'import des élèves :", error);
    return res.status(500).json({
      message: "Erreur serveur lors de l'import.",
    });
  }
}
