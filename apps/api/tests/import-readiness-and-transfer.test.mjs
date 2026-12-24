import assert from "node:assert/strict";
import { test } from "node:test";

process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";

const { prisma } = await import("../src/lib/prisma.ts");
const { importerEleves, ImportSchemaNotReadyError } =
  await import("../src/modules/eleves/informations/fiche/importEleves.service.ts");
const { InscriptionService } =
  await import("../src/modules/eleves/re.inscription/re.inscription.service.ts");
const { importElevesController } =
  await import("../src/modules/eleves/informations/fiche/importEleves.controller.ts");

test("import fails closed when the foreign key is missing or cannot be checked", async () => {
  const originalQuery = prisma.$queryRaw;
  const originalFindMany = prisma.classe.findMany;
  let ready = false;
  let unavailable = false;
  let classCalls = 0;
  prisma.$queryRaw = async () => {
    if (unavailable) throw new Error("unavailable");
    return [{ ready }];
  };
  prisma.classe.findMany = async () => {
    classCalls += 1;
    return [];
  };
  const user = { schoolId: "school", role: "ADMIN" };
  try {
    await assert.rejects(importerEleves([{}], user), ImportSchemaNotReadyError);
    assert.equal(classCalls, 0);
    const response = {
      statusCode: 0,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };
    await importElevesController({ user, body: { eleves: [{}] } }, response);
    assert.equal(response.statusCode, 503);
    assert.equal(classCalls, 0);
    unavailable = true;
    const originalConsoleError = console.error;
    console.error = () => {};
    try {
      await assert.rejects(
        importerEleves([{}], user),
        ImportSchemaNotReadyError,
      );
    } finally {
      console.error = originalConsoleError;
    }
    assert.equal(classCalls, 0);
    unavailable = false;
    ready = true;
    const result = await importerEleves([{}], user);
    assert.equal(classCalls, 1);
    assert.equal(result.errors.length, 1);
  } finally {
    prisma.$queryRaw = originalQuery;
    prisma.classe.findMany = originalFindMany;
  }
});

test("cross-school transfers allocate in the destination; same-school moves retain their matricule", async () => {
  let schoolId = "source";
  const statements = [];
  const tx = {
    $executeRaw: async (strings, ...values) => {
      statements.push([strings.join("?"), values]);
    },
    eleve: {
      findUnique: async () => ({
        id: "student",
        schoolId,
        classeId: "old",
        matricule: 7,
      }),
      findFirst: async () => ({ matricule: 12 }),
      update: async (args) => args.data,
    },
  };
  const originalFindUnique = prisma.classe.findUnique;
  const originalTransaction = prisma.$transaction;
  prisma.classe.findUnique = async () => ({ schoolId: "destination" });
  prisma.$transaction = async (callback) => callback(tx);
  try {
    const service = new InscriptionService();
    const user = { schoolId: null, role: "SUDO_ADMIN" };
    const transferred = await service.reinscrireEleveExistant(
      "student",
      "new",
      "destination",
      user,
    );
    assert.equal(transferred.matricule, 13);
    assert.equal(statements.length, 2);
    assert.equal(statements[1][1][0], "eleve-matricule:destination");
    schoolId = "destination";
    statements.length = 0;
    const moved = await service.reinscrireEleveExistant(
      "student",
      "new",
      "destination",
      user,
    );
    assert.equal(moved.matricule, 7);
    assert.equal(statements.length, 1);
    await assert.rejects(
      service.reinscrireEleveExistant("student", "new", "destination", {
        schoolId: "source",
        role: "ADMIN",
      }),
      /UNAUTHORIZED_SCHOOL_TRANSFER/,
    );
  } finally {
    prisma.classe.findUnique = originalFindUnique;
    prisma.$transaction = originalTransaction;
  }
});
