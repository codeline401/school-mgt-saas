import { Multer } from "multer";
import fs from "node:fs/promises";
import path from "node:path";
import {
  envoyerBufferR2,
  lireBufferR2,
  supprimerObject,
} from "../lib/r2.service.js";
import { prisma } from "../lib/prisma.js";
import { randomUUID } from "crypto";

const R2_PREFIX = "r2://"; // Prefix used for R2 storage URLs
const LOCAL_SIGNATURE_DIR = path.resolve(process.cwd(), "uploads/signatures");

export class SignatureInvalideError extends Error {}

export class SignatureConflictError extends Error {}

export class SignatureMigrationError extends Error {}

/**
 * Génère un nom de dossier valide pour une école donnée.
 * @param nom Nom de l'école
 * @returns Le nom du dossier valide pour l'école
 */
function nomDossierEcole(nom: string): string {
  // Generate a valid folder name for the school by replacing invalid characters and trimming whitespace
  const dossier = nom.replace(/[\\/\u0000-\u001f\u007f]/g, "-").trim(); // Replace invalid characters with hyphens and trim whitespace

  if (!dossier || dossier === "." || dossier === "..") {
    throw new SignatureInvalideError("Le nom de l'école est invalide");
  }
  return dossier; // Return the validated and sanitized folder name for the school
}

/**
 * Valide si le fichier est une image PNG ou JPEG
 * @param file Le fichier à valider
 * @returns Le type MIME de l'image si elle est valide
 * @throws SignatureInvalideError Si le fichier n'est pas une image PNG ou JPEG
 */
function validerImage(file: Express.Multer.File): string {
  const signaturePng = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ]); // PNG file signature

  const isPng =
    file.mimetype === "image/png" &&
    file.buffer.subarray(0, 8).equals(signaturePng); // Check if the file is a valid PNG image

  const isJpeg =
    ["image/jpeg", "image/jpg"].includes(file.mimetype) &&
    file.buffer.length >= 3 && // Ensure the buffer has enough bytes for JPEG signature check
    file.buffer[0] === 0xff && // JPEG file signature (SOI marker)
    file.buffer[1] === 0xd8 && // JPEG file signature (SOI marker)
    file.buffer[2] === 0xff; // Check if the file is a valid JPEG image

  if (isPng) return "image/png"; // Return MIME type for valid PNG image
  if (isJpeg) return "image/jpeg"; // Return MIME type for valid JPEG image

  throw new SignatureInvalideError(
    "Le fichier doit être une image PNG ou JPEG",
  );
}

/**
 * Extrait la clé de l'objet R2 à partir du chemin du fichier R2
 * @param filePath Le chemin du fichier R2
 * @returns La clé de l'objet R2 extraite du chemin
 * @throws SignatureMigrationError Si le fichier n'est pas un chemin R2 valide
 * @throws Error Si la clé R2 extraite est invalide
 */
function extraireCleR2(filePath: string): string {
  if (!filePath.startsWith(R2_PREFIX)) {
    throw new SignatureMigrationError(
      "Cette ancienne signature doit être migré vers le R2 ou envoyé à nouveau.",
    );
  }

  const objectKey = filePath.slice(R2_PREFIX.length); // Extract the object key from the R2 URL

  if (!objectKey) {
    throw new Error("Clé R2 de la signature invalide.");
  }

  return objectKey; // Return the extracted object key from the R2 URL
}

function cheminSignatureLocale(filePath: string): string {
  const absolutePath = path.resolve(process.cwd(), filePath);
  const relativePath = path.relative(LOCAL_SIGNATURE_DIR, absolutePath);

  if (
    !relativePath ||
    relativePath === ".." ||
    relativePath.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relativePath)
  ) {
    throw new SignatureMigrationError("Chemin de signature locale invalide.");
  }

  return absolutePath;
}

/**
 * Nettoie le fichier R2 en le supprimant si c'est un chemin R2 valide
 * @param filePath Le chemin du fichier R2 à nettoyer
 * @returns Une promesse qui se résout lorsque l'objet R2 est supprimé ou si le chemin n'est pas un chemin R2 valide
 */
async function nettoyerAncienneSignature(filePath: string): Promise<void> {
  try {
    if (filePath.startsWith(R2_PREFIX)) {
      await supprimerObject(extraireCleR2(filePath));
    } else {
      await fs.unlink(cheminSignatureLocale(filePath));
    }
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return;
    }
    console.error("Erreur lors de la suppression de l'objet R2 :", error); // Log the error if deletion fails
  }
}

/**
 * Signe le fichier R2 en le convertissant en URL de données encodée en base64
 * @param filePath Le chemin du fichier R2
 * @param mimeType Le type MIME de l'image
 * @returns Une promesse qui se résout avec l'URL de données encodée en base64 de l'image
 */
export async function singatureToDataUrl(
  filePath: string,
  mimeType: string,
): Promise<string> {
  const buffer = filePath.startsWith(R2_PREFIX)
    ? await lireBufferR2(extraireCleR2(filePath))
    : await fs.readFile(cheminSignatureLocale(filePath));

  return `data:${mimeType};base64,${buffer.toString("base64")}`; // Convert the buffer to a base64-encoded data URL with the specified MIME type
}

/**
 * Enregistre la signature d'un utilisateur dans R2 et met à jour la base de données
 * @param userId L'identifiant de l'utilisateur pour lequel enregistrer la signature
 * @param file Le fichier de la signature à enregistrer
 * @returns Une promesse qui se résout lorsque la signature est enregistrée avec succès ou rejette en cas d'erreur
 */
export async function enregistrerSignature(
  userId: string,
  file: Express.Multer.File,
) {
  const utilisateur = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      school: {
        select: { nom: true },
      },
    },
  });

  if (!utilisateur?.school) {
    throw new SignatureInvalideError(
      "Vous devez être rattaché à une école pour enregistrer une signature",
    );
  }

  const mimeType = validerImage(file); // Validate the image and get its MIME type
  const extension = mimeType === "image/png" ? "png" : "jpg"; // Determine the file extension based on the MIME type
  const dossier = nomDossierEcole(utilisateur.school.nom); // Get the folder name for the school based on its name

  const objectKey =
    `schools/${dossier}/signature/` + `${userId}_${randomUUID()}.${extension}`; // Construct the object key for the signature file in R2

  const nouveauChemin = `${R2_PREFIX}${objectKey}`; // Construct the new R2 path for the signature file

  const ancienneSignature = await prisma.signature.findUnique({
    where: { userId },
  });

  await envoyerBufferR2(objectKey, file.buffer, mimeType); // Upload the buffer to R2 with the specified MIME type

  let signature;
  try {
    signature = await prisma.$transaction(async (tx) => {
      if (ancienneSignature) {
        const result = await tx.signature.updateMany({
          where: {
            userId,
            filePath: ancienneSignature.filePath,
          },
          data: {
            filePath: nouveauChemin,
            mimeType,
          },
        });

        if (result.count !== 1) {
          throw new SignatureConflictError(
            "La signature a été modifiée simultanément. Réessayer.",
          );
        }
        return tx.signature.findUniqueOrThrow({ where: { userId } });
      }

      return tx.signature.create({
        data: {
          userId,
          filePath: nouveauChemin,
          mimeType,
        },
      });
    });
  } catch (error) {
    await nettoyerAncienneSignature(nouveauChemin); // Clean up the uploaded signature from R2 in case of an error

    if (
      typeof error === "object" && // Check if the error is an object
      error !== null && // Ensure the error is not null
      "code" in error && // Ensure the error has a code property
      error.code === "P2002" // Check if the error code indicates a unique constraint violation (conflict)
    ) {
      throw new SignatureConflictError(
        "La signature a été modifiée simultanément. Réessayer.",
      );
    }

    throw error; // Rethrow the error if it's not a known conflict error
  }

  if (ancienneSignature) {
    await nettoyerAncienneSignature(ancienneSignature.filePath);
  }

  return signature;
}

export async function supprimerSignature(userId: string): Promise<boolean> {
  const signature = await prisma.signature.findUnique({
    where: { userId },
  });

  if (!signature) return false; // Return false if no signature exists for the user

  const result = await prisma.signature.deleteMany({
    where: {
      userId,
      filePath: signature.filePath,
    },
  });

  if (result.count !== 1) {
    throw new SignatureConflictError(
      "La signature a été modifiée simultanément. Réessayer.",
    );
  }

  await nettoyerAncienneSignature(signature.filePath); // Clean up the signature after successful deletion
  return true; // Return true to indicate successful deletion
}
