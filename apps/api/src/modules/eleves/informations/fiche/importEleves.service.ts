import { z } from "zod";
import { prisma } from "../../../../lib/prisma.js";
import { FicheEleveService } from "./fiche.service.js";
import { createEleveSchema } from "./fiche.schema.js";

const MAX_IMPORT_ROWS = 500;

export class ImportSchemaNotReadyError extends Error {}

async function assertImportSchemaReady() {
  try {
    const [result] = await prisma.$queryRaw<{ ready: boolean }[]>`
      SELECT EXISTS (
        SELECT 1 FROM pg_constraint c
        WHERE c.contype = 'f'
          AND c.conrelid = to_regclass('"Eleve"')
          AND c.confrelid = to_regclass('"Classe"')
          AND c.convalidated
          AND c.confdeltype = 'r'
          AND c.conkey = ARRAY[(SELECT attnum FROM pg_attribute
            WHERE attrelid = c.conrelid AND attname = 'classeId' AND NOT attisdropped)]::smallint[]
          AND c.confkey = ARRAY[(SELECT attnum FROM pg_attribute
            WHERE attrelid = c.confrelid AND attname = 'id' AND NOT attisdropped)]::smallint[]
          AND NOT EXISTS (
            SELECT 1 FROM pg_constraint other
            WHERE other.contype = 'f' AND other.conrelid = c.conrelid
              AND other.confdeltype <> 'r'
              AND (SELECT attnum FROM pg_attribute WHERE attrelid = c.conrelid
                AND attname = 'classeId' AND NOT attisdropped) = ANY(other.conkey)
          )
      ) AS ready
    `;
    if (result?.ready) return;
  } catch (error) {
    console.error("Impossible de vérifier la contrainte d'import des élèves :", error);
  }
  throw new ImportSchemaNotReadyError("La base de données n'est pas prête pour l'import.");
}

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date attendue au format AAAA-MM-JJ")
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year!, month! - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month! - 1 &&
      date.getUTCDate() === day
    );
  }, "Date invalide");

const importRowSchema = z.object({
  ligne: z.number().int().min(2),
  nom: z.string().trim().min(2).max(100),
  prenom: z.string().trim().min(2).max(100),
  classe: z.string().trim().min(1).max(150),
  classeId: z.string().uuid(),
  dateNaissance: z.union([z.literal(""), dateSchema]).optional(),
  telephone: z.string().trim().max(30).optional(),
  adresse: z.string().trim().max(150).optional(),
});

type ImportUser = { schoolId: string; role: string };

function displayValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function importerEleves(rows: unknown[], user: ImportUser) {
  if (rows.length === 0 || rows.length > MAX_IMPORT_ROWS) {
    throw new Error(
      `L'import doit contenir entre 1 et ${MAX_IMPORT_ROWS} lignes.`,
    );
  }

  await assertImportSchemaReady();

  const classes = await prisma.classe.findMany({
    where: { schoolId: user.schoolId },
    select: { id: true, nom: true },
  });

  const classesById = new Map<string, (typeof classes)[number]>();
  for (const classe of classes) {
    classesById.set(classe.id, classe);
  }

  let created = 0;
  const errors: {
    ligne: number;
    nom: string;
    prenom: string;
    raison: string;
  }[] = [];

  for (let index = 0; index < rows.length; index += 1) {
    const raw = rows[index];
    const candidate =
      typeof raw === "object" && raw !== null
        ? (raw as Record<string, unknown>)
        : {};
    const ligne =
      typeof candidate.ligne === "number" ? candidate.ligne : index + 2;
    const nom = displayValue(candidate.nom);
    const prenom = displayValue(candidate.prenom);

    const fail = (raison: string) => {
      errors.push({ ligne, nom, prenom, raison });
    };

    const parsedRow = importRowSchema.safeParse({ ...candidate, ligne });
    if (!parsedRow.success) {
      fail(parsedRow.error.issues.map((issue) => issue.message).join("; "));
      continue;
    }

    const row = parsedRow.data;
    if (!classesById.has(row.classeId)) {
      fail(
        `La classe « ${row.classe} » n'est plus disponible dans cette école.`,
      );
      continue;
    }

    const payload = createEleveSchema.safeParse({
      nom: row.nom,
      prenom: row.prenom,
      classeId: row.classeId,
      dateNaissance: row.dateNaissance || undefined,
      telephone: row.telephone || undefined,
      adresse: row.adresse ? { logement: row.adresse } : undefined,
    });

    if (!payload.success) {
      fail(payload.error.issues.map((issue) => issue.message).join("; "));
      continue;
    }

    try {
      await FicheEleveService.createFicheEleve(payload.data, user);
      created += 1;
    } catch (error) {
      console.error(`[IMPORT ELEVE] Échec ligne ${ligne}:`, error);
      fail(
        "Erreur serveur lors de la création. Réessayez ou contactez le support.",
      );
    }
  }

  return { created, errors };
}
