import { randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Request } from "express";
import { prisma } from "../lib/prisma.js";
import {
  creerUrlTelechargement,
  creerUrlUpload,
  listerObjectsR2,
  supprimerObject,
  verifierObject,
} from "../lib/r2.service.js";
import { createDocumentSchema } from "../schemas/documentSchema.js";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation":
    "pptx",
};

const MAX_DOCUMENT_SIZE_BYTES = 20 * 1024 * 1024;
type AuthenticatedUser = NonNullable<Request["user"]>;

function sanitizePathSegment(value: string | null | undefined): string {
  return (
    value?.replace(/[\\/\u0000-\u001f\u007f]/g, "_").trim() || "sans-matiere"
  );
}

function classeDocumentFolder(
  schoolName: string,
  classeName: string,
  matiereName: string | null | undefined,
): string {
  return `schools/${sanitizePathSegment(schoolName)}/documentsClasse/${sanitizePathSegment(classeName)}/${sanitizePathSegment(matiereName)}/`;
}

function isIssuedDocumentKey(
  objectKey: string,
  classeId: string,
  matiereId: string | undefined,
): boolean {
  const segments = objectKey.split("/");
  const filename = segments.at(-1) ?? "";
  const expectedPrefix = `${classeId}__${matiereId ?? "sans-matiere"}__`;

  return (
    segments.length === 6 &&
    segments[0] === "schools" &&
    segments[2] === "documentsClasse" &&
    filename.startsWith(expectedPrefix) &&
    /^[0-9a-f-]{36}\.(pdf|jpg|png|doc|docx|xls|xlsx|ppt|pptx)$/i.test(
      filename.slice(expectedPrefix.length),
    )
  );
}

function localDocumentDiskPath(filePath: string): string {
  const filename = filePath.split(/[\\/]/).pop();
  if (!filename || filename === "." || filename === "..") {
    throw new Error("Chemin de document local invalide.");
  }
  return join(
    dirname(fileURLToPath(import.meta.url)),
    "../../uploads/documents",
    filename,
  );
}

async function addDownloadUrl<
  T extends { filePath: string; titre: string; mimeType: string },
>(document: T) {
  return {
    ...document,
    downloadUrl: await creerUrlTelechargement(
      document.filePath,
      document.titre,
      document.mimeType,
      undefined,
      "inline",
    ),
  };
}

export class DocumentServiceError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "DocumentServiceError";
  }
}

async function getAccessibleClasse(user: AuthenticatedUser, classeId: string) {
  const classe = await prisma.classe.findUnique({ where: { id: classeId } });
  if (!classe) throw new DocumentServiceError("Classe non trouvée.", 404);

  if (user.role !== "SUDO_ADMIN" && user.schoolId !== classe.schoolId) {
    throw new DocumentServiceError("Accès refusé.", 403);
  }

  return classe;
}

const DOCUMENT_UPLOAD_ROLES = ["SUDO_ADMIN", "ADMIN", "PROF"];

function assertCanUploadDocuments(user: AuthenticatedUser): void {
  if (!DOCUMENT_UPLOAD_ROLES.includes(user.role)) {
    throw new DocumentServiceError("Accès refusé.", 403);
  }
}

export async function listClasseDocuments(
  user: AuthenticatedUser,
  classeId: string,
) {
  await getAccessibleClasse(user, classeId);

  const documents = await prisma.document.findMany({
    where: { classeId, deletionPending: false },
    include: {
      uploadedBy: {
        select: { id: true, nom: true, prenom: true, role: true },
      },
      matiere: { select: { id: true, nom: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return documents;
}

export async function getClasseDocumentOpenUrl(
  user: AuthenticatedUser,
  classeId: string,
  documentId: string,
) {
  await getAccessibleClasse(user, classeId);
  const document = await prisma.document.findFirst({
    where: { id: documentId, classeId, deletionPending: false },
    select: {
      filePath: true,
      titre: true,
      mimeType: true,
      storageBackend: true,
    },
  });
  if (!document) {
    throw new DocumentServiceError("Document non trouvé.", 404);
  }

  if (document.storageBackend === "R2") {
    return creerUrlTelechargement(
      document.filePath,
      document.titre,
      document.mimeType,
      undefined,
      "inline",
    );
  }

  const filename = document.filePath.split(/[\\/]/).pop();
  if (!filename) throw new DocumentServiceError("Chemin invalide.", 500);
  return `/uploads/documents/${encodeURIComponent(filename)}`;
}

export async function createClasseDocumentUploadUrl(
  user: AuthenticatedUser,
  classeId: string,
  mimeType: unknown,
  matiereId: unknown,
  contentLength: unknown,
) {
  const classe = await getAccessibleClasse(user, classeId);
  assertCanUploadDocuments(user); // Vérifie que l'utilisateur a le droit de téléverser des documents

  if (
    typeof mimeType !== "string" ||
    !Object.prototype.hasOwnProperty.call(ALLOWED_MIME_TYPES, mimeType)
  ) {
    throw new DocumentServiceError("Type de fichier non autorisé.", 400);
  }

  if (
    typeof contentLength !== "number" ||
    !Number.isSafeInteger(contentLength) ||
    contentLength < 1
  ) {
    throw new DocumentServiceError("Taille de fichier invalide.", 400);
  }
  if (contentLength > MAX_DOCUMENT_SIZE_BYTES) {
    throw new DocumentServiceError(
      "Le fichier dépasse la limite de 20 Mo.",
      413,
    );
  }

  const school = await prisma.school.findUnique({
    where: { id: classe.schoolId },
    select: { nom: true },
  });
  if (!school) throw new DocumentServiceError("École non trouvée.", 404);

  let matiereName: string | null = null;
  if (matiereId !== undefined && matiereId !== null && matiereId !== "") {
    if (typeof matiereId !== "string") {
      throw new DocumentServiceError("Matière invalide.", 400);
    }
    const matiere = await prisma.matiere.findFirst({
      where: { id: matiereId, classeId },
      select: { nom: true },
    });
    if (!matiere) {
      throw new DocumentServiceError(
        "Matière non trouvée dans cette classe.",
        404,
      );
    }
    matiereName = matiere.nom;
  }

  const objectKey = `${classeDocumentFolder(school.nom, classe.nom, matiereName)}${classeId}__${typeof matiereId === "string" ? matiereId : "sans-matiere"}__${randomUUID()}.${
    ALLOWED_MIME_TYPES[mimeType]
  }`;
  const upload = await creerUrlUpload(
    objectKey,
    mimeType,
    undefined,
    contentLength,
  );

  return { objectKey, ...upload };
}

export async function createClasseDocument(
  user: AuthenticatedUser,
  classeId: string,
  body: unknown,
) {
  const objectKey =
    body &&
    typeof body === "object" &&
    "objectKey" in body &&
    typeof body.objectKey === "string"
      ? body.objectKey
      : "";

  if (!objectKey.trim()) {
    throw new DocumentServiceError("La clé R2 du fichier est requise.", 400);
  }

  const validatedData = createDocumentSchema.parse(body);
  const classe = await getAccessibleClasse(user, classeId);

  assertCanUploadDocuments(user); // Vérifie que l'utilisateur a le droit de téléverser des documents

  if (validatedData.matiereId) {
    const matiere = await prisma.matiere.findFirst({
      where: { id: validatedData.matiereId, classeId },
    });
    if (!matiere) {
      throw new DocumentServiceError(
        "Matière non trouvée dans cette classe.",
        404,
      );
    }
  }

  if (!isIssuedDocumentKey(objectKey, classeId, validatedData.matiereId)) {
    throw new DocumentServiceError("Clé R2 invalide.", 400);
  }

  const documentInclude = {
    uploadedBy: {
      select: { id: true, nom: true, prenom: true, role: true },
    },
    matiere: { select: { id: true, nom: true } },
  } as const;
  const existingDocument = await prisma.document.findFirst({
    where: { filePath: objectKey, storageBackend: "R2" },
    include: documentInclude,
  });
  if (existingDocument) {
    if (
      existingDocument.classeId !== classeId ||
      existingDocument.deletionPending
    ) {
      throw new DocumentServiceError("Conflit pour cette clé R2.", 409);
    }
    return addDownloadUrl(existingDocument);
  }

  let metadata;
  try {
    metadata = await verifierObject(objectKey);
  } catch (error) {
    const statusCode =
      error && typeof error === "object" && "$metadata" in error
        ? (error.$metadata as { httpStatusCode?: number }).httpStatusCode
        : undefined;
    if (statusCode === 404 || statusCode === 403) {
      throw new DocumentServiceError(
        "Fichier introuvable dans R2. Envoyez-le avant de l'enregistrer.",
        400,
      );
    }
    throw error;
  }

  const mimeType = metadata.ContentType;
  if (
    !mimeType ||
    !Object.prototype.hasOwnProperty.call(ALLOWED_MIME_TYPES, mimeType)
  ) {
    throw new DocumentServiceError("Type de fichier non autorisé.", 400);
  }

  if ((metadata.ContentLength ?? 0) > MAX_DOCUMENT_SIZE_BYTES) {
    throw new DocumentServiceError(
      "Le fichier dépasse la limite de 20 Mo.",
      413,
    );
  }

  let document;
  try {
    document = await prisma.document.create({
      data: {
        titre: validatedData.titre,
        description: validatedData.description ?? null,
        type: validatedData.type,
        filePath: objectKey,
        mimeType,
        storageBackend: "R2",
        classeId,
        schoolId: classe.schoolId,
        uploadedById: user.id,
        ...(validatedData.matiereId
          ? { matiereId: validatedData.matiereId }
          : {}),
      },
      include: documentInclude,
    });
  } catch (error) {
    const isUniqueConflict =
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002";
    if (isUniqueConflict) {
      const competingDocument = await prisma.document.findFirst({
        where: { filePath: objectKey, storageBackend: "R2" },
        include: documentInclude,
      });
      if (
        competingDocument?.classeId === classeId &&
        !competingDocument.deletionPending
      ) {
        return addDownloadUrl(competingDocument);
      }
      throw new DocumentServiceError("Conflit pour cette clé R2.", 409);
    }
    throw error;
  }

  return addDownloadUrl(document);
}

export async function deleteClasseDocument(
  user: AuthenticatedUser,
  classeId: string,
  documentId: string,
) {
  const document = await prisma.document.findFirst({
    where: { id: documentId, classeId },
  });
  if (!document) {
    throw new DocumentServiceError("Document non trouvé.", 404);
  }

  if (user.role !== "SUDO_ADMIN" && user.schoolId !== document.schoolId) {
    throw new DocumentServiceError("Accès refusé.", 403);
  }

  const canDelete =
    user.role === "SUDO_ADMIN" ||
    user.role === "ADMIN" ||
    document.uploadedById === user.id;
  if (!canDelete) {
    throw new DocumentServiceError(
      "Seul l'auteur ou un administrateur peut supprimer ce document.",
      403,
    );
  }

  if (!document.deletionPending) {
    await prisma.document.update({
      where: { id: documentId },
      data: { deletionPending: true },
    });
  }

  try {
    await processPendingDocumentDeletion(documentId);
  } catch (error) {
    console.error("Suppression de document différée:", error);
    throw new DocumentServiceError(
      "La suppression est en attente et sera réessayée automatiquement.",
      503,
    );
  }
}

async function processPendingDocumentDeletion(documentId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
  });
  if (!document?.deletionPending) return;

  if (document.storageBackend === "R2") {
    await supprimerObject(document.filePath);
  } else {
    try {
      await unlink(localDocumentDiskPath(document.filePath));
    } catch (error) {
      if (
        !(
          error &&
          typeof error === "object" &&
          "code" in error &&
          error.code === "ENOENT"
        )
      ) {
        throw error;
      }
    }
  }

  try {
    await prisma.document.delete({ where: { id: documentId } });
  } catch (error) {
    if (
      !(
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === "P2025"
      )
    ) {
      throw error;
    }
  }
}

async function retryPendingDocumentDeletions() {
  const documents = await prisma.document.findMany({
    where: { deletionPending: true },
    select: { id: true },
    take: 50,
    orderBy: { updatedAt: "asc" },
  });

  for (const document of documents) {
    try {
      await processPendingDocumentDeletion(document.id);
    } catch (error) {
      console.error(
        `Nouvel essai de suppression échoué (${document.id}):`,
        error,
      );
    }
  }
}

async function reclaimUnregisteredR2Uploads() {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;

  for (const prefix of ["schools/"]) {
    let continuationToken: string | undefined;
    do {
      const page = await listerObjectsR2(prefix, continuationToken);
      const expiredKeys = page.objects
        .filter((object) => object.lastModified.getTime() < cutoff)
        .map((object) => object.key);

      if (expiredKeys.length > 0) {
        const registered = await prisma.document.findMany({
          where: { storageBackend: "R2", filePath: { in: expiredKeys } },
          select: { filePath: true },
        });
        const registeredKeys = new Set(
          registered.map(({ filePath }) => filePath),
        );
        for (const objectKey of expiredKeys) {
          if (registeredKeys.has(objectKey)) continue;
          try {
            await supprimerObject(objectKey);
          } catch (error) {
            console.error(
              `Nettoyage d'upload R2 échoué (${objectKey}):`,
              error,
            );
          }
        }
      }

      continuationToken = page.continuationToken;
    } while (continuationToken);
  }
}

let documentCleanupRunning = false;
let lastOrphanCleanupAt = 0;

export function demarrerNettoyageDocuments() {
  const run = async () => {
    if (documentCleanupRunning) return;
    documentCleanupRunning = true;
    try {
      await retryPendingDocumentDeletions();
      if (Date.now() - lastOrphanCleanupAt >= 60 * 60 * 1000) {
        lastOrphanCleanupAt = Date.now();
        await reclaimUnregisteredR2Uploads();
      }
    } catch (error) {
      console.error("Nettoyage des documents échoué:", error);
    } finally {
      documentCleanupRunning = false;
    }
  };

  void run();
  const timer = setInterval(() => void run(), 60 * 1000);
  timer.unref();
}
