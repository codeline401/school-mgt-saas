import { Request, Response } from "express";
import { ZodError } from "zod";
import { AnnonceError, AnnonceService } from "./annonce.service.js";
import {
  annonceParamsSchema,
  annonceSchema,
  listGestionQuerySchema,
  listMesAnnoncesQuerySchema,
  suiviQuerySchema,
} from "./annonce.schema.js";

type UserContext = {
  userId: string;
  schoolId: string;
  role: string;
};

function getContext(req: Request): UserContext {
  if (!req.user) {
    throw new AnnonceError("Utilisateur non authentifié.", 401);
  }

  if (!req.user.schoolId) {
    throw new AnnonceError("Aucune école associée à l'utilisateur.", 403);
  }

  return {
    userId: req.user.id,
    schoolId: req.user.schoolId,
    role: req.user.role,
  };
}

function sendError(res: Response, error: unknown, fallback: string): Response {
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: "Données invalides",
      details: error.issues,
    });
  }

  if (error instanceof AnnonceError) {
    return res.status(error.status).json({ message: error.message });
  }

  console.error("Erreur annonces:", error);
  return res.status(500).json({ message: fallback });
}

// Authentifie, exécute l'action et convertit les erreurs connues en réponses HTTP
async function executer(
  req: Request,
  res: Response,
  statutSucces: number,
  messageErreur: string,
  action: (user: UserContext) => Promise<unknown>,
): Promise<Response> {
  try {
    const result = await action(getContext(req));
    return res.status(statutSucces).json(result);
  } catch (error) {
    return sendError(res, error, messageErreur);
  }
}

// --- Destinataires -----------------------------------------------------------

// GET /api/communication/annonces?type=&lu=&page=&limit=
export const listMesAnnonces = (req: Request, res: Response) =>
  executer(
    req,
    res,
    200,
    "Erreur lors de la récupération des annonces",
    (user) =>
      AnnonceService.listMine(
        user,
        listMesAnnoncesQuerySchema.parse(req.query),
      ),
  );

// GET /api/communication/annonces/:id
export const getMonAnnonce = (req: Request, res: Response) =>
  executer(
    req,
    res,
    200,
    "Erreur lors de la récupération de l'annonce",
    (user) =>
      AnnonceService.getMine(annonceParamsSchema.parse(req.params).id, user),
  );

// PATCH /api/communication/annonces/:id/read
export const markAsRead = (req: Request, res: Response) =>
  executer(req, res, 200, "Erreur lors du marquage de l'annonce", (user) =>
    AnnonceService.markRead(annonceParamsSchema.parse(req.params).id, user),
  );

// PATCH /api/communication/annonces/:id/accuse
export const accuserReception = (req: Request, res: Response) =>
  executer(req, res, 200, "Erreur lors de l'accusé de réception", (user) =>
    AnnonceService.accuser(annonceParamsSchema.parse(req.params).id, user),
  );

// --- Gestion (ADMIN) ---------------------------------------------------------

// GET /api/communication/annonces/gestion
export const listGestion = (req: Request, res: Response) =>
  executer(
    req,
    res,
    200,
    "Erreur lors de la récupération des annonces",
    (user) =>
      AnnonceService.listGestion(user, listGestionQuerySchema.parse(req.query)),
  );

// GET /api/communication/annonces/gestion/:id
export const getGestion = (req: Request, res: Response) =>
  executer(
    req,
    res,
    200,
    "Erreur lors de la récupération de l'annonce",
    (user) =>
      AnnonceService.getGestion(annonceParamsSchema.parse(req.params).id, user),
  );

// GET /api/communication/annonces/gestion/:id/suivi
export const getSuivi = (req: Request, res: Response) =>
  executer(req, res, 200, "Erreur lors de la récupération du suivi", (user) =>
    AnnonceService.getSuivi(
      annonceParamsSchema.parse(req.params).id,
      user,
      suiviQuerySchema.parse(req.query),
    ),
  );

// POST /api/communication/annonces/gestion
export const createAnnonce = (req: Request, res: Response) =>
  executer(req, res, 201, "Erreur lors de la création de l'annonce", (user) =>
    AnnonceService.create(annonceSchema.parse(req.body), user),
  );

// PUT /api/communication/annonces/gestion/:id
export const updateAnnonce = (req: Request, res: Response) =>
  executer(
    req,
    res,
    200,
    "Erreur lors de la modification de l'annonce",
    (user) =>
      AnnonceService.update(
        annonceParamsSchema.parse(req.params).id,
        annonceSchema.parse(req.body),
        user,
      ),
  );

// POST /api/communication/annonces/gestion/:id/publier
export const publierAnnonce = (req: Request, res: Response) =>
  executer(
    req,
    res,
    200,
    "Erreur lors de la publication de l'annonce",
    (user) =>
      AnnonceService.publier(annonceParamsSchema.parse(req.params).id, user),
  );

// POST /api/communication/annonces/gestion/:id/archiver
export const archiverAnnonce = (req: Request, res: Response) =>
  executer(req, res, 200, "Erreur lors de l'archivage de l'annonce", (user) =>
    AnnonceService.archiver(annonceParamsSchema.parse(req.params).id, user),
  );

// DELETE /api/communication/annonces/gestion/:id
export const deleteAnnonce = (req: Request, res: Response) =>
  executer(
    req,
    res,
    200,
    "Erreur lors de la suppression de l'annonce",
    (user) =>
      AnnonceService.remove(annonceParamsSchema.parse(req.params).id, user),
  );
