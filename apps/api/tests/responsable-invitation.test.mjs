import assert from "node:assert/strict";
import { test } from "node:test";

process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.JWT_SECRET ??= "test-secret";

const { default: express } = await import("express");
const { prisma } = await import("../src/lib/prisma.ts");
const { default: elevesRoutes } =
  await import("../src/modules/eleves/eleves.routes.ts");
const { ResponsableService } =
  await import("../src/modules/eleves/informations/responsable/responsable.service.ts");

test("parent activation is public, administration stays protected", async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/eleves", elevesRoutes);
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api/eleves/informations/responsables`;

  try {
    const activation = await fetch(`${base}/activation`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(activation.status, 400);
    assert.equal((await fetch(base)).status, 401);
  } finally {
    server.close();
  }
});

test("only an email change invalidates the pending invitation", async () => {
  const originalFind = prisma.parent.findUnique;
  const originalTransaction = prisma.$transaction;
  const deletions = [];
  prisma.parent.findUnique = async () => ({
    schoolId: "school",
    email: "ancien@exemple.com",
  });
  prisma.$transaction = async (callback) =>
    callback({
      parentInvitation: {
        deleteMany: async ({ where }) => deletions.push(where),
      },
      parent: { update: async ({ data }) => data },
    });
  const user = { schoolId: "school", role: "ADMIN" };

  try {
    await ResponsableService.updateResponsable(
      "parent",
      { email: "ancien@exemple.com" },
      user,
    );
    assert.deepEqual(deletions, []);
    await ResponsableService.updateResponsable(
      "parent",
      { email: "nouveau@exemple.com" },
      user,
    );
    assert.deepEqual(deletions, [{ parentId: "parent", usedAt: null }]);
  } finally {
    prisma.parent.findUnique = originalFind;
    prisma.$transaction = originalTransaction;
  }
});
