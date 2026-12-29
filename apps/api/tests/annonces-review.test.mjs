import assert from "node:assert/strict";
import { test } from "node:test";

process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";

const { prisma } = await import("../src/lib/prisma.ts");
const { AnnonceService } =
  await import("../src/modules/communication/annonces/annonce.service.ts");
const { NotificationService } =
  await import("../src/modules/communication/notifications/notification.service.ts");

const user = { userId: "user", schoolId: "school", role: "ADMIN" };

test("accuser preserves a concurrently recorded read timestamp", async () => {
  const originalFind = prisma.annonceDestinataire.findFirst;
  const originalUpdate = prisma.annonceDestinataire.updateMany;
  const originalMark = NotificationService.markReadByLien;
  const concurrentRead = new Date("2026-01-01T10:00:00Z");
  const state = { luAt: null, accuseLe: null };
  let first = true;

  prisma.annonceDestinataire.findFirst = async () => {
    const snapshot = {
      ...state,
      annonce: { id: "a", accuseRequis: true, createdBy: {} },
    };
    if (first) {
      first = false;
      state.luAt = concurrentRead;
    }
    return snapshot;
  };
  prisma.annonceDestinataire.updateMany = async ({ where, data }) => {
    if ("luAt" in where && state.luAt !== null) return { count: 0 };
    if ("accuseLe" in where && state.accuseLe !== null) return { count: 0 };
    Object.assign(state, data);
    return { count: 1 };
  };
  NotificationService.markReadByLien = async () => ({ count: 1 });
  try {
    await AnnonceService.accuser("a", user);
    assert.equal(state.luAt, concurrentRead);
    assert.ok(state.accuseLe instanceof Date);
  } finally {
    prisma.annonceDestinataire.findFirst = originalFind;
    prisma.annonceDestinataire.updateMany = originalUpdate;
    NotificationService.markReadByLien = originalMark;
  }
});

test("archiving returns the preserved recipient count", async () => {
  const originalUpdate = prisma.annonce.updateMany;
  const originalFind = prisma.annonce.findFirst;
  const originalCount = prisma.annonceDestinataire.count;
  prisma.annonce.updateMany = async () => ({ count: 1 });
  prisma.annonce.findFirst = async () => ({ id: "a", statut: "ARCHIVEE" });
  prisma.annonceDestinataire.count = async () => 7;
  try {
    const result = await AnnonceService.archiver("a", user);
    assert.equal(result.nombreDestinataires, 7);
  } finally {
    prisma.annonce.updateMany = originalUpdate;
    prisma.annonce.findFirst = originalFind;
    prisma.annonceDestinataire.count = originalCount;
  }
});

test("publication claims honor expiry, current schedule, and distinct cutoffs", async () => {
  const originalTransaction = prisma.$transaction;
  const originalNotify = NotificationService.notify;
  const now = Date.now();
  const updatedAt = new Date(now - 1000);
  let announcement;
  let notifications = 0;
  let recipients = 0;
  let onLock;

  const tx = {
    async $queryRaw() {
      onLock?.();
      return [{ id: "a" }];
    },
    annonce: {
      async updateMany({ where, data }) {
        if (where.statut === "PROGRAMMEE" && where.expireLe) {
          if (announcement.statut === "PROGRAMMEE" &&
              announcement.expireLe && announcement.expireLe <= where.expireLe.lte) {
            announcement.statut = data.statut;
            return { count: 1 };
          }
          return { count: 0 };
        }
        const statusMatches = typeof where.statut === "string"
          ? announcement.statut === where.statut
          : where.statut.in.includes(announcement.statut);
        const versionMatches = !where.updatedAt ||
          announcement.updatedAt.getTime() === where.updatedAt.getTime();
        const expiryMatches = !announcement.expireLe ||
          announcement.expireLe > where.AND[0].OR[1].expireLe.gt;
        const dateCondition = where.AND[1];
        const cutoff = dateCondition.publieLe?.lte ??
          dateCondition.OR[1].publieLe.lte;
        const scheduleMatches = announcement.publieLe
          ? announcement.publieLe <= cutoff
          : Boolean(dateCondition.OR);
        if (!statusMatches || !versionMatches || !expiryMatches || !scheduleMatches) {
          return { count: 0 };
        }
        Object.assign(announcement, data);
        return { count: 1 };
      },
      async findUniqueOrThrow() { return announcement; },
    },
    user: { async findMany() { return [{ id: "recipient" }]; } },
    annonceDestinataire: {
      async createMany({ data }) { recipients += data.length; return { count: data.length }; },
    },
  };
  prisma.$transaction = async (callback) => callback(tx);
  NotificationService.notify = async (data) => { notifications += data.length; };
  const reset = (overrides = {}) => {
    announcement = {
      id: "a", statut: "PROGRAMMEE", publieLe: new Date(now - 1000),
      expireLe: null, updatedAt, schoolId: "school", createdById: "author",
      cible: "ECOLE", roles: [], classeIds: [], type: "ANNONCE", titre: "Test",
      ...overrides,
    };
    notifications = 0;
    recipients = 0;
    onLock = undefined;
  };
  try {
    reset({ expireLe: new Date(now + 30_000) });
    onLock = () => { announcement.expireLe = new Date(Date.now() - 1); };
    assert.equal(await AnnonceService.diffuser("a", { type: "planifiee" }), null);
    assert.equal(announcement.statut, "ARCHIVEE");
    assert.equal(notifications, 0);
    assert.equal(recipients, 0);

    reset();
    onLock = () => { announcement.publieLe = new Date(now + 30_000); };
    assert.equal(await AnnonceService.diffuser("a", { type: "planifiee" }), null);
    assert.equal(announcement.statut, "PROGRAMMEE");
    assert.equal(notifications, 0);
    assert.equal(recipients, 0);
    onLock = undefined;
    const manual = await AnnonceService.diffuser("a", { type: "manuelle", updatedAt });
    assert.equal(manual.nombreDestinataires, 1);
    assert.equal(notifications, 1);
    assert.equal(recipients, 1);

    reset({ publieLe: new Date(now + 120_000) });
    assert.equal(await AnnonceService.diffuser("a", { type: "manuelle", updatedAt }), null);
    assert.equal(notifications, 0);
    assert.equal(recipients, 0);

    reset({ updatedAt: new Date(now) });
    assert.equal(await AnnonceService.diffuser("a", { type: "manuelle", updatedAt }), null);
    assert.equal(notifications, 0);
    assert.equal(recipients, 0);

    reset();
    const scheduled = await AnnonceService.diffuser("a", { type: "planifiee" });
    assert.equal(scheduled.nombreDestinataires, 1);
    assert.equal(announcement.statut, "PUBLIEE");
    assert.equal(notifications, 1);
    assert.equal(recipients, 1);
  } finally {
    prisma.$transaction = originalTransaction;
    NotificationService.notify = originalNotify;
  }
});
