import { Request, Response } from "express"; // Import the Request type from Express for type checking
import { MessagerieError, MessagerieService } from "./messagerie.service.js"; //
import { ZodError } from "zod";
import {
  createConversationSchema,
  sendMessageSchema,
} from "./messagerie.schema.js";

/**
 * Récupère le contexte de l'utilisateur authentifié à partir de la requête Express
 * @param req La requête Express contenant l'utilisateur authentifié
 * @returns Un objet contenant l'ID de l'utilisateur, l'ID de l'école et le rôle de l'utilisateur
 */
function getContext(req: Request) {
  if (!req.user) {
    throw new MessagerieError("Utilisateur non authentifie.", 401);
  }

  if (!req.user.schoolId) {
    throw new MessagerieError("Aucune ecole associee a l'utilsateur", 403);
  }

  return {
    userId: req.user.id, // ID de l'utilisateur authentifié
    schoolId: req.user.schoolId, // ID de l'école associée à l'utilisateur
    role: req.user.role, // Rôle de l'utilisateur authentifié
  };
}

/**
 * Envoie une réponse d'erreur appropriée en fonction du type d'erreur rencontré.
 * @param res La réponse Express utilisée pour envoyer l'erreur
 * @param error L'erreur à traiter
 * @param fallback Le message de repli à utiliser en cas d'erreur inconnue
 * @returns La réponse Express contenant l'erreur
 */
function sendError(res: Response, error: unknown, fallback: string): Response {
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: "Donnees invalides",
      details: error.issues,
    });
  }

  if (error instanceof MessagerieError) {
    return res.status(error.status).json({ message: error.message });
  }

  console.error("Erreur messagerie:", error); // Log the error for debugging purposes
  return res.status(500).json({ message: fallback }); // Return a generic 500 error with the fallback message
}

/**
 * Récupère les contacts de l'utilisateur authentifié
 * @param req La requête Express contenant l'utilisateur authentifié
 * @param res La réponse Express utilisée pour envoyer les contacts ou l'erreur
 * @returns La réponse Express contenant les contacts ou l'erreur
 */
export async function getContact(req: Request, res: Response) {
  try {
    const contacts = await MessagerieService.getContacts(getContext(req)); // Récupère les contacts de l'utilisateur authentifié
    return res.status(200).json(contacts); // Renvoie les contacts en réponse avec un statut 200
  } catch (error) {
    return sendError(res, error, "Erreur lors de la récupération des contacts");
  }
}

/**
 * Récupère les conversations de l'utilisateur authentifié
 * @param req La requête Express contenant l'utilisateur authentifié
 * @param res La réponse Express utilisée pour envoyer les conversations ou l'erreur
 * @returns La réponse Express contenant les conversations ou l'erreur
 */
export async function getConversations(req: Request, res: Response) {
  try {
    const conversations = await MessagerieService.getConversations(
      getContext(req),
    ); // Récupère les conversations de l'utilisateur authentifié
    return res.status(200).json(conversations); // Renvoie les conversations en réponse avec un statut 200
  } catch (error) {
    return sendError(
      res,
      error,
      "Erreur lors de la récupération des conversations",
    );
  }
}

/**
 * Récupère une conversation spécifique de l'utilisateur authentifié par son ID
 * @param req La requête Express contenant l'utilisateur authentifié et l'ID de la conversation
 * @param res La réponse Express utilisée pour envoyer la conversation ou l'erreur
 * @returns La réponse Express contenant la conversation ou l'erreur
 */
export async function getConversation(req: Request, res: Response) {
  try {
    const conversationId = String(req.params.id); // Récupère l'ID de la conversation depuis les paramètres de la requête
    const conversation = await MessagerieService.getConversationById(
      conversationId,
      getContext(req),
    ); // Récupère la conversation correspondante
    return res.status(200).json(conversation); // Renvoie la conversation en réponse avec un statut 200
  } catch (error) {
    return sendError(
      res,
      error,
      "Erreur lors de la récupération de la conversation",
    );
  }
}

/**
 * Crée une nouvelle conversation pour l'utilisateur authentifié
 * @param req La requête Express contenant l'utilisateur authentifié et les données de la conversation
 * @param res La réponse Express utilisée pour envoyer la conversation créée ou l'erreur
 * @returns La réponse Express contenant la conversation créée ou l'erreur
 */
export async function createConversation(req: Request, res: Response) {
  try {
    const input = createConversationSchema.parse(req.body); // Valide et parse les données de la conversation

    const conversation = await MessagerieService.createConversation(
      input,
      getContext(req),
    ); // Crée une nouvelle conversation

    return res.status(201).json(conversation); // Renvoie la conversation créée en réponse avec un statut 201
  } catch (error) {
    return sendError(
      res,
      error,
      "Erreur lors de la création de la conversation",
    );
  }
}

/**
 * Envoie un message dans une conversation existante
 * @param req La requête Express contenant l'utilisateur authentifié, l'ID de la conversation et les données du message
 * @param res La réponse Express utilisée pour envoyer le message envoyé ou l'erreur
 * @returns La réponse Express contenant le message envoyé ou l'erreur
 */
export async function sendMessage(req: Request, res: Response) {
  try {
    const conversationId = String(req.params.id); // Récupère l'ID de la conversation depuis les paramètres de la requête
    const input = sendMessageSchema.parse(req.body); // Valide et parse les données du message

    const message = await MessagerieService.sendMessage(
      conversationId,
      input.contenu,
      getContext(req),
      input.clientRequestId,
    ); // Envoie le message

    return res.status(201).json(message); // Renvoie le message envoyé en réponse avec un statut 201
  } catch (error) {
    return sendError(res, error, "Erreur lors de l'envoi du message");
  }
}

/**
 * Archive une conversation existante pour l'utilisateur authentifié
 * @param req La requête Express contenant l'utilisateur authentifié et l'ID de la conversation à archiver
 * @param res La réponse Express utilisée pour envoyer le résultat de l'archivage ou l'erreur
 * @returns La réponse Express contenant le résultat de l'archivage ou l'erreur
 */
export async function markConversationRead(req: Request, res: Response) {
  try {
    const conversationId = String(req.params.id);
    const messageId =
      typeof req.body?.messageId === "string" ? req.body.messageId : "";

    if (!messageId) {
      return res.status(400).json({ message: "Message lu requis." });
    }

    const result = await MessagerieService.markConversationRead(
      conversationId,
      messageId,
      getContext(req),
    );

    return res.status(200).json(result);
  } catch (error) {
    return sendError(res, error, "Erreur lors de la mise à jour de la lecture");
  }
}

export async function archiveConversation(req: Request, res: Response) {
  try {
    const conversationId = String(req.params.id); // Récupère l'ID de la conversation depuis les paramètres de la requête

    const result = await MessagerieService.archiveConversation(
      conversationId,
      getContext(req),
    ); // Archive la conversation
    return res.status(200).json(result); // Renvoie le résultat de l'archivage en réponse avec un statut 200
  } catch (error) {
    return sendError(
      res,
      error,
      "Erreur lors de l'archivage de la conversation",
    );
  }
}
