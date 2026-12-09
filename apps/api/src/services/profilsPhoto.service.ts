import { randomUUID } from "node:crypto";
import {
  creerUrlTelechargement,
  creerUrlUpload,
  verifierObject,
} from "../lib/r2.service.js";
import { prisma } from "../lib/prisma.js";
import { Prisma } from "../generated/prisma/client.js";

const MAX_PHOTO_SIZE = 2 * 1024 * 1024; // 2 MB

const PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
};
const PHOTO_PREFIX = "profile-photos";

export class ProfilPhotoError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
    this.name = "ProfilPhotoError";
  }
}

function isProfilePhotoKey(value: string): boolean {
  return (
    /^profile-photos\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|gif|webp)$/i.test(
      value,
    ) ||
    /^schools\/[0-9a-f-]{36}\/profile-photos\/[0-9a-f-]{36}\.(jpg|png|gif|webp)$/i.test(
      value,
    )
  );
}

function isNewProfilePhotoKey(value: string, schoolId: string): boolean {
  return (
    value.startsWith(`${PHOTO_PREFIX}/${schoolId}/`) &&
    /^profile-photos\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|gif|webp)$/i.test(
      value,
    )
  );
}

export async function verifierReservationPhotoProfil(
  tx: Prisma.TransactionClient,
  objectKey: string,
): Promise<void> {
  await tx.$executeRaw`
    SELECT pg_advisory_xact_lock(hashtextextended(${objectKey}, 0))
  `;

  const reservation = await tx.r2OrphanCleanup.findUnique({
    where: { objectKey },
    select: { objectKey: true },
  });
  if (reservation) {
    throw new ProfilPhotoError(
      "Cette photo est en cours de nettoyage. Envoyez-la de nouveau.",
      409,
    );
  }
}

/**
 * Crée une URL de téléchargement pour la photo de profil d'une école.
 * @param schoolId L'identifiant de l'école.
 * @param mimeType Le type MIME de la photo.
 * @param contentLength La taille de la photo en octets.
 * @returns Un objet contenant la clé de l'objet et les informations de téléchargement.
 */
export async function creerUrlUploadPhotoProfil(
  schoolId: string,
  mimeType: unknown,
  contentLength: unknown,
) {
  if (
    typeof mimeType !== "string" ||
    !Object.prototype.hasOwnProperty.call(PHOTO_TYPES, mimeType)
  ) {
    throw new ProfilPhotoError("Type de photo non autorisé.");
  }

  if (
    typeof contentLength !== "number" ||
    !Number.isSafeInteger(contentLength) ||
    contentLength < 1 ||
    contentLength > MAX_PHOTO_SIZE
  ) {
    throw new ProfilPhotoError("La photo doit peser au maximum 2 Mo.", 413);
  }

  const school = await prisma.school.findUnique({
    where: { id: schoolId },
    select: { id: true },
  });
  if (!school) throw new ProfilPhotoError("École introuvable.", 404);

  const objectKey = `${PHOTO_PREFIX}/${schoolId}/${randomUUID()}.${PHOTO_TYPES[mimeType]}`;
  const upload = await creerUrlUpload(
    objectKey,
    mimeType,
    undefined,
    contentLength,
  );

  return { objectKey, ...upload };
}

/**
 * Valide la photo de profil d'une école en vérifiant la clé de l'objet et ses métadonnées.
 * @param objectKey La clé de l'objet de la photo de profil.
 * @param schoolId L'identifiant de l'école.
 * @returns La clé de l'objet validée.
 */
export async function validerPhotoProfil(
  objectKey: string,
  schoolId: string,
): Promise<string> {
  if (!isNewProfilePhotoKey(objectKey, schoolId)) {
    throw new ProfilPhotoError("Clé de photo de profil invalide.");
  }

  let metadata;
  try {
    metadata = await verifierObject(objectKey);
  } catch (error) {
    const statusCode =
      error && typeof error === "object" && "$metadata" in error
        ? (error.$metadata as { httpStatusCode?: number }).httpStatusCode
        : undefined;
    const errorName =
      error && typeof error === "object" && "name" in error
        ? error.name
        : undefined;

    if (
      statusCode === 404 ||
      errorName === "NotFound" ||
      errorName === "NoSuchKey"
    ) {
      throw new ProfilPhotoError("Photo introuvable dans R2.", 400);
    }
    throw error;
  }
  if (
    !metadata.ContentType ||
    !Object.prototype.hasOwnProperty.call(PHOTO_TYPES, metadata.ContentType) ||
    metadata.ContentLength === undefined ||
    metadata.ContentLength < 1 ||
    metadata.ContentLength > MAX_PHOTO_SIZE
  ) {
    throw new ProfilPhotoError(
      "Photo de profil invalide ou trop volumineuse.",
      metadata.ContentLength !== undefined &&
        metadata.ContentLength > MAX_PHOTO_SIZE
        ? 413
        : 400,
    );
  }
  return objectKey;
}

/**
 * Obtient l'URL de téléchargement d'une photo de profil à partir de sa clé.
 * Si la clé n'est pas valide ou si elle est nulle, retourne l'URL telle quelle ou null.
 * @param photoUrl La clé de l'objet de la photo de profil.
 * @returns L'URL de téléchargement de la photo de profil ou null.
 */
export async function obtenirUrlPhotoProfil(
  photoUrl: string | null | undefined,
): Promise<string | null> {
  if (!photoUrl) return null; // Retourne null si l'URL de la photo est nulle ou indéfinie

  // Conserve l'affichage des anciennes data URLs et les URLs dajà stockées
  if (!isProfilePhotoKey(photoUrl)) return photoUrl; // Retourne l'URL telle quelle si ce n'est pas une clé de photo de profil valide

  const extension = photoUrl.split(".").pop()?.toLowerCase(); // Récupère l'extension du fichier de la photo de profil
  const mimeType =
    extension === "jpg"
      ? "image/jpeg"
      : extension
        ? `image/${extension}`
        : "application/octet-stream"; // Détermine le type MIME en fonction de l'extension du fichier

  return creerUrlTelechargement(
    photoUrl, // La clé de l'objet de la photo de profil
    `photo.${extension ?? "jpg"}`, // Nom du fichier pour le téléchargement
    mimeType, // Type MIME du fichier pour le téléchargement
    undefined, // Taille du fichier pour le téléchargement (optionnelle)
    "inline", // Indique que le fichier doit être affiché en ligne plutôt que téléchargé en tant que pièce jointe
  );
}

export async function presenterPhotoProfil<
  T extends { photoUrl: string | null },
>(profil: T): Promise<T & { photoKey: string | null }> {
  const photoKey =
    profil.photoUrl && isProfilePhotoKey(profil.photoUrl)
      ? profil.photoUrl
      : null;

  return {
    ...profil,
    photoKey,
    photoUrl: await obtenirUrlPhotoProfil(profil.photoUrl),
  };
}
