import { randomUUID } from "node:crypto";
import type { Request } from "express";
import { prisma } from "../lib/prisma.js";
import {
  creerUrlTelechargement,
  creerUrlUpload,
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

export async function listClasseDocuments(
  user: AuthenticatedUser,
  classeId: string,
) {
  await getAccessibleClasse(user, classeId);

  const documents = await prisma.document.findMany({
    where: { classeId },
    include: {
      uploadedBy: {
        select: { id: true, nom: true, prenom: true, role: true },
      },
      matiere: { select: { id: true, nom: true } },
      school: { select: { id: true, nom: true } },
      classe: { select: { id: true, nom: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return Promise.all(
    documents.map(async (document) => ({
      ...document,
      ...(document.filePath.startsWith(
        classeDocumentFolder(
          document.school.nom,
          document.classe.nom,
          document.matiere?.nom,
        ),
      )
        ? {
            downloadUrl: await creerUrlTelechargement(
              document.filePath,
              document.titre,
              document.mimeType,
              undefined,
              "inline",
            ),
          }
        : {}),
    })),
  );
}

export async function createClasseDocumentUploadUrl(
  user: AuthenticatedUser,
  classeId: string,
  mimeType: unknown,
  matiereId: unknown,
) {
  const classe = await getAccessibleClasse(user, classeId);

  if (
    typeof mimeType !== "string" ||
    !Object.prototype.hasOwnProperty.call(ALLOWED_MIME_TYPES, mimeType)
  ) {
    throw new DocumentServiceError("Type de fichier non autorisé.", 400);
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

  const objectKey = `${classeDocumentFolder(school.nom, classe.nom, matiereName)}${randomUUID()}.${
    ALLOWED_MIME_TYPES[mimeType]
  }`;
  const upload = await creerUrlUpload(objectKey, mimeType);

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

  const existingDocument = await prisma.document.findFirst({
    where: { filePath: objectKey },
    select: { id: true },
  });
  if (existingDocument) {
    throw new DocumentServiceError(
      "Ce fichier R2 est déjà associé à un document.",
      409,
    );
  }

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

  const [school, matiere] = await Promise.all([
    prisma.school.findUnique({
      where: { id: classe.schoolId },
      select: { nom: true },
    }),
    validatedData.matiereId
      ? prisma.matiere.findFirst({
          where: { id: validatedData.matiereId, classeId },
          select: { nom: true },
        })
      : Promise.resolve(null),
  ]);
  if (!school) throw new DocumentServiceError("École non trouvée.", 404);

  const expectedFolder = classeDocumentFolder(
    school.nom,
    classe.nom,
    matiere?.nom,
  );
  if (!objectKey.startsWith(expectedFolder)) {
    throw new DocumentServiceError("Clé R2 invalide.", 400);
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
    await supprimerObject(objectKey);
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
        classeId,
        schoolId: classe.schoolId,
        uploadedById: user.id,
        ...(validatedData.matiereId
          ? { matiereId: validatedData.matiereId }
          : {}),
      },
      include: {
        uploadedBy: {
          select: { id: true, nom: true, prenom: true, role: true },
        },
        matiere: { select: { id: true, nom: true } },
      },
    });
  } catch (error) {
    await supprimerObject(objectKey).catch((cleanupError) => {
      console.error("Erreur de nettoyage de l'objet R2:", cleanupError);
    });
    throw error;
  }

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

export async function deleteClasseDocument(
  user: AuthenticatedUser,
  classeId: string,
  documentId: string,
) {
  const document = await prisma.document.findFirst({
    where: { id: documentId, classeId },
    include: {
      school: { select: { nom: true } },
      classe: { select: { nom: true } },
      matiere: { select: { nom: true } },
    },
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

  if (
    document.filePath.startsWith(
      classeDocumentFolder(
        document.school.nom,
        document.classe.nom,
        document.matiere?.nom,
      ),
    )
  ) {
    await supprimerObject(document.filePath);
  }
  await prisma.document.delete({ where: { id: documentId } });
}
