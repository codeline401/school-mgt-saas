import type { Prisma } from "../../generated/prisma/client.js";

export async function allocateMatricule(tx: Prisma.TransactionClient, schoolId: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`eleve-matricule:${schoolId}`}, 0))`;
  const lastEleve = await tx.eleve.findFirst({
    where: { schoolId },
    orderBy: { matricule: "desc" },
    select: { matricule: true },
  });
  return (lastEleve?.matricule ?? 0) + 1;
}