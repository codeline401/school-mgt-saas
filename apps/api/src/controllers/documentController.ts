import { Request, Response } from "express";
import { ZodError } from "zod";
import {
  createClasseDocument as saveClasseDocument,
  createClasseDocumentUploadUrl as generateClasseDocumentUploadUrl,
  deleteClasseDocument as removeClasseDocument,
  DocumentServiceError,
  getClasseDocumentOpenUrl,
  listClasseDocuments,
} from "../services/document.service.js";

async function respond<T>(
  res: Response,
  status: number,
  action: () => Promise<T>,
) {
  try {
    const result = await action();
    if (status === 204) return res.status(204).end();
    if (status === 302 && typeof result === "string") {
      return res.redirect(status, result);
    }
    return res.status(status).json(result);
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ error: error.issues });
    }
    if (error instanceof DocumentServiceError) {
      return res.status(error.status).json({ error: error.message });
    }

    console.error("Erreur document:", error);
    return res.status(500).json({ error: "Une erreur est survenue." });
  }
}

export const getClasseDocuments = (req: Request, res: Response) =>
  respond(res, 200, () =>
    listClasseDocuments(
      req.user!,
      (req.params as { classeId: string }).classeId,
    ),
  );

export const createClasseDocumentUploadUrl = (req: Request, res: Response) =>
  respond(res, 200, () =>
    generateClasseDocumentUploadUrl(
      req.user!,
      (req.params as { classeId: string }).classeId,
      req.body?.mimeType,
      req.body?.matiereId,
      req.body?.contentLength,
    ),
  );

export const openClasseDocument = (req: Request, res: Response) =>
  respond(res, 302, () =>
    getClasseDocumentOpenUrl(
      req.user!,
      (req.params as { classeId: string }).classeId,
      (req.params as { documentId: string }).documentId,
    ),
  );

export const createClasseDocument = (req: Request, res: Response) =>
  respond(res, 201, () =>
    saveClasseDocument(
      req.user!,
      (req.params as { classeId: string }).classeId,
      req.body,
    ),
  );

export const deleteClasseDocument = (req: Request, res: Response) =>
  respond(res, 204, () =>
    removeClasseDocument(
      req.user!,
      (req.params as { classeId: string }).classeId,
      (req.params as { documentId: string }).documentId,
    ),
  );
