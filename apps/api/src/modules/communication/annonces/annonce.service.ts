import type {
  Annonce,
  Prisma,
  StatutAnnonce,
} from "../../../generated/prisma/client.js";
import { prisma } from "../../../lib/prisma.js";
import { NotificationService } from "../notifications/notification.service.js";
import type {
  AnnonceInput,
  ListGestionQuery,
  ListMesAnnoncesQuery,
  SuiviQuery,
} from "./annonce.schema.js";

type UserContext = {
  userId: string;
  schoolId: string;
  role: string;
};

type Db = Prisma.TransactionClient;

type DiffusionMode =
  | { type: "manuelle"; updatedAt: Date }
  | { type: "planifiee" };

export class AnnonceError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
  ) {
    super(message);
    this.name = "AnnonceError";
  }
}

// En dessous de ce délai, une annonce "programmée" est publiée immédiatement
const TOLERANCE_PUBLICATION_MS = 60_000;
const ROLES_PAR_CLASSE_DEFAUT = ["PARENT", "PROF"];
const MODIFIABLES: StatutAnnonce[] = ["BROUILLON", "PROGRAMMEE"];

// Données exposées au destinataire
const mineSelect = {
  luAt: true,
  accuseLe: true,
  annonce: {
    select: {
      id: true,
      type: true,
      titre: true,
      contenu: true,
      accuseRequis: true,
      publieLe: true,
      expireLe: true,
      createdBy: { select: { nom: true, prenom: true } },
    },
  },
} satisfies Prisma.AnnonceDestinataireSelect;

type MineRow = Prisma.AnnonceDestinataireGetPayload<{
  select: typeof mineSelect;
}>;

export class AnnonceService {
  // ---------------------------------------------------------------------------
  // Destinataires
  // ---------------------------------------------------------------------------

  /**
   * Liste paginée des annonces publiées et non expirées reçues par l'utilisateur
   * @param user Le contexte de l'utilisateur
   * @param query Filtres : lu (optionnel), type (optionnel), page, limit
   * @returns Les annonces paginées reçues par l'utilisateur
   */
  static async listMine(user: UserContext, query: ListMesAnnoncesQuery) {
    const where: Prisma.AnnonceDestinataireWhereInput = {
      userId: user.userId,
      ...(query.lu !== undefined
        ? { luAt: query.lu ? { not: null } : null }
        : {}),
      annonce: {
        ...this.visibleWhere(user.schoolId),
        ...(query.type ? { type: query.type } : {}),
      },
    };

    const [rows, total] = await Promise.all([
      prisma.annonceDestinataire.findMany({
        where,
        select: mineSelect,
        orderBy: { annonce: { publieLe: "desc" } },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.annonceDestinataire.count({ where }),
    ]);

    return {
      data: rows.map((row) => this.toMine(row)),
      pagination: this.pagination(query.page, query.limit, total),
    };
  }

  /**
   * Récupère une annonce reçue par l'utilisateur, en vérifiant qu'elle est visible et non expirée.
   * @param id L'identifiant de l'annonce
   * @param user Le contexte de l'utilisateur
   * @returns L'annonce reçue par l'utilisateur
   */
  static async getMine(id: string, user: UserContext) {
    return this.toMine(await this.findMine(id, user));
  }

  /**
   * Marque l'annonce comme lue et la notification associée avec elle
   * @param id L'identifiant de l'annonce
   * @param user Le contexte de l'utilisateur
   * @returns L'annonce mise à jour
   */
  static async markRead(id: string, user: UserContext) {
    const row = await this.findMine(id, user);

    if (!row.luAt) {
      await prisma.annonceDestinataire.updateMany({
        where: { annonceId: id, userId: user.userId, luAt: null },
        data: { luAt: new Date() },
      });
    }

    await NotificationService.markReadByLien(user, `/annonces/${id}`);
    return this.toMine(await this.findMine(id, user));
  }

  /**
   * Confirme la réception d'une annonce qui l'exige (idempotent)
   * @param id L'identifiant de l'annonce
   * @param user Le contexte de l'utilisateur
   * @returns L'annonce mise à jour
   */
  static async accuser(id: string, user: UserContext) {
    const row = await this.findMine(id, user);

    if (!row.annonce.accuseRequis) {
      throw new AnnonceError(
        "Cette annonce ne demande pas d'accusé de réception.",
        400,
      );
    }

    const now = new Date();
    await prisma.annonceDestinataire.updateMany({
      where: { annonceId: id, userId: user.userId, luAt: null },
      data: { luAt: now },
    });
    await prisma.annonceDestinataire.updateMany({
      where: { annonceId: id, userId: user.userId, accuseLe: null },
      data: { accuseLe: now },
    });

    await NotificationService.markReadByLien(user, `/annonces/${id}`);
    return this.toMine(await this.findMine(id, user));
  }

  // ---------------------------------------------------------------------------
  // Gestion (ADMIN)
  // ---------------------------------------------------------------------------

  /**
   * Liste paginée des annonces pour la gestion (ADMIN)
   * @param user Le contexte de l'utilisateur
   * @param query Les filtres et la pagination
   * @returns Les annonces paginées pour la gestion
   */
  static async listGestion(user: UserContext, query: ListGestionQuery) {
    const where: Prisma.AnnonceWhereInput = {
      schoolId: user.schoolId,
      ...(query.type ? { type: query.type } : {}),
      ...(query.statut ? { statut: query.statut } : {}),
      ...(query.accuseRequis !== undefined
        ? { accuseRequis: query.accuseRequis }
        : {}),
    };

    const [annonces, total] = await Promise.all([
      prisma.annonce.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          createdBy: { select: { id: true, nom: true, prenom: true } },
          _count: { select: { destinataires: true } },
        },
      }),
      prisma.annonce.count({ where }),
    ]);

    const ids = annonces.map((annonce) => annonce.id);
    const [lus, accuses] = await Promise.all([
      prisma.annonceDestinataire.groupBy({
        by: ["annonceId"],
        where: { annonceId: { in: ids }, luAt: { not: null } },
        _count: { _all: true },
      }),
      prisma.annonceDestinataire.groupBy({
        by: ["annonceId"],
        where: { annonceId: { in: ids }, accuseLe: { not: null } },
        _count: { _all: true },
      }),
    ]);

    const lusParAnnonce = new Map(lus.map((r) => [r.annonceId, r._count._all]));
    const accusesParAnnonce = new Map(
      accuses.map((r) => [r.annonceId, r._count._all]),
    );

    return {
      data: annonces.map(({ _count, ...annonce }) => ({
        ...annonce,
        stats: {
          destinataires: _count.destinataires,
          lus: lusParAnnonce.get(annonce.id) ?? 0,
          accuses: accusesParAnnonce.get(annonce.id) ?? 0,
        },
      })),
      pagination: this.pagination(query.page, query.limit, total),
    };
  }

  /**
   * Récupère une annonce pour la gestion (ADMIN) avec ses statistiques.
   * @param id L'identifiant de l'annonce
   * @param user Le contexte de l'utilisateur
   * @returns L'annonce pour la gestion avec ses statistiques
   */
  static async getGestion(id: string, user: UserContext) {
    const annonce = await prisma.annonce.findFirst({
      where: { id, schoolId: user.schoolId },
      include: { createdBy: { select: { id: true, nom: true, prenom: true } } },
    });

    if (!annonce) throw new AnnonceError("Annonce introuvable.", 404);

    return { ...annonce, stats: await this.stats(id) };
  }

  /**
   * Suivi nominatif des lectures et accusés (non lus en premier)
   * @param id L'identifiant de l'annonce
   * @param user Le contexte de l'utilisateur
   * @param query Les filtres et la pagination
   * @returns Les destinataires de l'annonce avec leur statut de lecture et d'accusé
   */
  static async getSuivi(id: string, user: UserContext, query: SuiviQuery) {
    await this.findOwned(id, user);

    const where: Prisma.AnnonceDestinataireWhereInput = {
      annonceId: id,
      ...(query.lu !== undefined
        ? { luAt: query.lu ? { not: null } : null }
        : {}),
    };

    const [data, total, resume] = await Promise.all([
      prisma.annonceDestinataire.findMany({
        where,
        select: {
          id: true,
          luAt: true,
          accuseLe: true,
          user: { select: { id: true, nom: true, prenom: true, role: true } },
        },
        orderBy: [
          { luAt: { sort: "asc", nulls: "first" } },
          { user: { nom: "asc" } },
        ],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.annonceDestinataire.count({ where }),
      this.stats(id),
    ]);

    return {
      data,
      resume,
      pagination: this.pagination(query.page, query.limit, total),
    };
  }

  /**
   * Crée une nouvelle annonce en brouillon ou la publie si demandé.
   * @param input Les données de l'annonce à créer
   * @param user Le contexte de l'utilisateur
   * @returns L'annonce créée ou publiée selon le cas
   */
  static async create(input: AnnonceInput, user: UserContext) {
    await this.assertClassesInSchool(
      this.toData(input).classeIds,
      user.schoolId,
    );

    const annonce = await prisma.annonce.create({
      data: {
        ...this.toData(input),
        schoolId: user.schoolId,
        createdById: user.userId,
      },
    });

    return input.publier
      ? this.publier(annonce.id, user)
      : this.result(annonce);
  }

  /**
   * Modifie un brouillon ou une annonce programmée (elle repasse en brouillon)
   * @param id L'identifiant de l'annonce
   * @param input Les nouvelles données de l'annonce
   * @param user Le contexte de l'utilisateur
   * @returns L'annonce mise à jour ou publiée selon le cas
   */
  static async update(id: string, input: AnnonceInput, user: UserContext) {
    const data = this.toData(input);
    await this.assertClassesInSchool(data.classeIds, user.schoolId);

    const { count } = await prisma.annonce.updateMany({
      where: { id, schoolId: user.schoolId, statut: { in: MODIFIABLES } },
      data: { ...data, statut: "BROUILLON" },
    });

    if (count === 0) {
      await this.findOwned(id, user); // 404 si elle n'existe pas
      throw new AnnonceError(
        "Une annonce publiée ou archivée ne peut plus être modifiée.",
        409,
      );
    }

    return input.publier
      ? this.publier(id, user)
      : this.result(await this.findOwned(id, user));
  }

  /**
   * Publie une annonce : immédiatement, ou la programme si publieLe est dans le futur
   * @param id L'identifiant de l'annonce
   * @param user Le contexte de l'utilisateur
   * @returns L'annonce publiée ou programmée selon le cas
   */
  static async publier(id: string, user: UserContext) {
    const annonce = await this.findOwned(id, user);

    if (!MODIFIABLES.includes(annonce.statut)) {
      throw new AnnonceError(
        "Cette annonce est déjà publiée ou archivée.",
        409,
      );
    }

    const now = Date.now();

    if (annonce.expireLe && annonce.expireLe.getTime() <= now) {
      throw new AnnonceError("La date d'expiration est dépassée.", 422);
    }

    if (
      annonce.publieLe &&
      annonce.publieLe.getTime() > now + TOLERANCE_PUBLICATION_MS
    ) {
      const { count } = await prisma.annonce.updateMany({
        where: {
          id,
          schoolId: user.schoolId,
          statut: { in: MODIFIABLES },
          updatedAt: annonce.updatedAt,
        },
        data: { statut: "PROGRAMMEE" },
      });

      if (count === 0) {
        throw new AnnonceError("Cette annonce vient d'être modifiée.", 409);
      }

      return this.result(await this.findOwned(id, user));
    }

    const diffusion = await this.diffuser(id, {
      type: "manuelle",
      updatedAt: annonce.updatedAt,
    });

    if (!diffusion) {
      throw new AnnonceError(
        "Cette annonce a changé ou n'est plus publiable.",
        409,
      );
    }

    return this.result(diffusion.annonce, diffusion.nombreDestinataires);
  }

  /**
   * Archive une annonce programmée ou publiée
   * @param id L'identifiant de l'annonce
   * @param user Le contexte de l'utilisateur
   * @returns L'annonce archivée
   */
  static async archiver(id: string, user: UserContext) {
    const { count } = await prisma.annonce.updateMany({
      where: {
        id,
        schoolId: user.schoolId,
        statut: { in: ["PROGRAMMEE", "PUBLIEE"] },
      },
      data: { statut: "ARCHIVEE" },
    });

    if (count === 0) {
      await this.findOwned(id, user);
      throw new AnnonceError(
        "Seule une annonce programmée ou publiée peut être archivée.",
        409,
      );
    }

    const annonce = await this.findOwned(id, user);
    const nombreDestinataires = await prisma.annonceDestinataire.count({
      where: { annonceId: id },
    });
    return this.result(annonce, nombreDestinataires);
  }

  /**
   * Supprime une annonce modifiable (brouillon ou programmée)
   * @param id L'identifiant de l'annonce
   * @param user Le contexte de l'utilisateur
   * @returns Un objet indiquant le succès de l'opération
   */
  static async remove(id: string, user: UserContext) {
    const { count } = await prisma.annonce.deleteMany({
      where: { id, schoolId: user.schoolId, statut: { in: MODIFIABLES } },
    });

    if (count === 0) {
      await this.findOwned(id, user);
      throw new AnnonceError(
        "Une annonce publiée ne peut pas être supprimée : archivez-la.",
        409,
      );
    }

    return { ok: true };
  }

  // ---------------------------------------------------------------------------
  // Diffusion (utilisée aussi par le planificateur)
  // ---------------------------------------------------------------------------

  /**
   * Fige les destinataires, publie l'annonce et envoie les notifications, de façon atomique.
   * Le statut sert de verrou : si un autre processus a déjà publié, retourne null.
   * @param annonceId L'identifiant de l'annonce à diffuser
   * @param mode Les conditions de publication manuelle ou planifiée
   * @returns L'annonce diffusée avec le nombre de destinataires, ou null si déjà publiée
   */
  static async diffuser(annonceId: string, mode: DiffusionMode) {
    return prisma.$transaction(
      async (tx) => {
        // Évalue les échéances après acquisition du verrou, pas avant une attente.
        await tx.$queryRaw`SELECT "id" FROM "Annonce" WHERE "id" = ${annonceId} FOR UPDATE`;
        const now = new Date();
        await tx.annonce.updateMany({
          where: {
            id: annonceId,
            statut: "PROGRAMMEE",
            expireLe: { lte: now },
          },
          data: { statut: "ARCHIVEE" },
        });

        const claim = await tx.annonce.updateMany({
          where: {
            id: annonceId,
            statut:
              mode.type === "planifiee" ? "PROGRAMMEE" : { in: MODIFIABLES },
            ...(mode.type === "manuelle" ? { updatedAt: mode.updatedAt } : {}),
            AND: [
              { OR: [{ expireLe: null }, { expireLe: { gt: now } }] },
              mode.type === "planifiee"
                ? { publieLe: { lte: now } }
                : {
                    OR: [
                      { publieLe: null },
                      {
                        publieLe: {
                          lte: new Date(now.getTime() + TOLERANCE_PUBLICATION_MS),
                        },
                      },
                    ],
                  },
            ],
          },
          data: { statut: "PUBLIEE", publieLe: now },
        });

        if (claim.count === 0) return null;

        const annonce = await tx.annonce.findUniqueOrThrow({
          where: { id: annonceId },
        });
        const userIds = await this.resolveRecipientIds(tx, annonce);

        await tx.annonceDestinataire.createMany({
          data: userIds.map((userId) => ({ annonceId, userId })),
          skipDuplicates: true,
        });

        const prefixe =
          annonce.type === "CIRCULAIRE"
            ? "Nouvelle circulaire"
            : "Nouvelle annonce";

        await NotificationService.notify(
          userIds.map((userId) => ({
            userId,
            schoolId: annonce.schoolId,
            message: `${prefixe} : ${annonce.titre}`,
            lien: `/annonces/${annonce.id}`,
          })),
          tx,
        );

        return { annonce, nombreDestinataires: userIds.length };
      },
      { timeout: 30_000 },
    );
  }

  /**
   * Calcule les utilisateurs visés par une annonce (l'auteur est exclu)
   * @param db La connexion à la base de données
   * @param annonce Les informations de l'annonce nécessaires pour déterminer les destinataires
   * @returns La liste des identifiants des utilisateurs visés
   */
  private static async resolveRecipientIds(
    db: Db,
    annonce: Pick<
      Annonce,
      "schoolId" | "cible" | "roles" | "classeIds" | "createdById"
    >,
  ): Promise<string[]> {
    const { schoolId, cible, roles, classeIds } = annonce;
    const ids = new Set<string>();

    if (cible === "ECOLE" || cible === "ROLES") {
      const users = await db.user.findMany({
        where: {
          schoolId,
          role: cible === "ROLES" ? { in: roles } : { not: "SUDO_ADMIN" },
        },
        select: { id: true },
      });
      users.forEach((u) => ids.add(u.id));
    } else {
      const voulus = new Set<string>(
        roles.length > 0 ? roles : ROLES_PAR_CLASSE_DEFAUT,
      );

      if (voulus.has("PARENT")) {
        const parents = await db.parent.findMany({
          where: {
            schoolId,
            userId: { not: null },
            OR: [
              {
                elevesEnfants: {
                  some: { classeId: { in: classeIds }, deletedAt: null },
                },
              },
              {
                affiliations: {
                  some: {
                    eleve: { classeId: { in: classeIds }, deletedAt: null },
                  },
                },
              },
            ],
          },
          select: { userId: true },
        });
        parents.forEach((p) => p.userId && ids.add(p.userId));
      }

      if (voulus.has("PROF")) {
        const profs = await db.professeur.findMany({
          where: {
            schoolId,
            userId: { not: null },
            classes: { some: { id: { in: classeIds } } },
          },
          select: { userId: true },
        });
        profs.forEach((p) => p.userId && ids.add(p.userId));
      }

      if (voulus.has("ELEVE")) {
        const eleves = await db.eleve.findMany({
          where: {
            schoolId,
            userId: { not: null },
            classeId: { in: classeIds },
            deletedAt: null,
          },
          select: { userId: true },
        });
        eleves.forEach((e) => e.userId && ids.add(e.userId));
      }
    }

    ids.delete(annonce.createdById);
    return [...ids];
  }

  // ---------------------------------------------------------------------------
  // Utilitaires
  // ---------------------------------------------------------------------------

  /**
   * Prépare les conditions de visibilité pour les annonces d'une école donnée
   * @param schoolId L'identifiant de l'école
   * @returns Les conditions de visibilité pour les annonces de l'école donnée
   */
  private static visibleWhere(schoolId: string): Prisma.AnnonceWhereInput {
    return {
      schoolId,
      statut: "PUBLIEE",
      OR: [{ expireLe: null }, { expireLe: { gt: new Date() } }],
    };
  }

  /**
   * Transforme les données d'entrée d'une annonce en un format compatible avec la base de données
   * @param input Les données de l'annonce à transformer
   * @returns Les données prêtes à être utilisées pour la création ou la mise à jour d'une annonce
   */
  private static toData(input: AnnonceInput) {
    return {
      type: input.type,
      titre: input.titre,
      contenu: input.contenu,
      cible: input.cible,
      roles: input.cible === "ECOLE" ? [] : [...new Set(input.roles)],
      classeIds: input.cible === "CLASSES" ? [...new Set(input.classeIds)] : [],
      accuseRequis: input.accuseRequis,
      publieLe: input.publieLe ?? null,
      expireLe: input.expireLe ?? null,
    };
  }

  /**
   * Vérifie que toutes les classes spécifiées appartiennent à l'école donnée
   * @param classeIds Les identifiants des classes à vérifier
   * @param schoolId L'identifiant de l'école
   * @returns Une promesse résolue si toutes les classes appartiennent à l'école, sinon une erreur est levée
   */
  private static async assertClassesInSchool(
    classeIds: string[],
    schoolId: string,
  ) {
    if (classeIds.length === 0) return;

    const count = await prisma.classe.count({
      where: { id: { in: classeIds }, schoolId },
    });

    if (count !== classeIds.length) {
      throw new AnnonceError(
        "Une ou plusieurs classes sont introuvables.",
        422,
      );
    }
  }

  /**
   * Recherche une annonce appartenant à l'école de l'utilisateur
   * @param id L'identifiant de l'annonce à rechercher
   * @param user Le contexte de l'utilisateur effectuant la recherche
   * @returns L'annonce appartenant à l'école de l'utilisateur si elle existe, sinon une erreur est levée
   */
  private static async findOwned(id: string, user: UserContext) {
    const annonce = await prisma.annonce.findFirst({
      where: { id, schoolId: user.schoolId },
    });

    if (!annonce) throw new AnnonceError("Annonce introuvable.", 404);
    return annonce;
  }

  /**
   * Recherche une annonce destinée à l'utilisateur
   * @param id L'identifiant de l'annonce à rechercher
   * @param user Le contexte de l'utilisateur effectuant la recherche
   * @returns L'annonce destinée à l'utilisateur si elle existe, sinon une erreur est levée
   */
  private static async findMine(id: string, user: UserContext) {
    const row = await prisma.annonceDestinataire.findFirst({
      where: {
        annonceId: id,
        userId: user.userId,
        annonce: this.visibleWhere(user.schoolId),
      },
      select: mineSelect,
    });

    if (!row) throw new AnnonceError("Annonce introuvable.", 404);
    return row;
  }

  /**
   * Retourne un objet représentant l'annonce destinée à l'utilisateur avec les informations de lecture et d'accusé de réception
   * @param row La ligne de la table annonceDestinataire contenant les informations de l'annonce et de l'utilisateur
   * @returns Un objet représentant l'annonce destinée à l'utilisateur avec les informations de lecture et d'accusé de réception
   */
  private static toMine(row: MineRow) {
    const { annonce } = row;

    return {
      id: annonce.id,
      type: annonce.type,
      titre: annonce.titre,
      contenu: annonce.contenu,
      accuseRequis: annonce.accuseRequis,
      publieLe: annonce.publieLe,
      expireLe: annonce.expireLe,
      auteur: annonce.createdBy,
      lu: row.luAt !== null,
      luAt: row.luAt,
      accuseLe: row.accuseLe,
    };
  }

  /**
   * Retourne les statistiques d'une annonce, incluant le nombre de destinataires, de lectures et d'accusés de réception
   * @param annonceId L'identifiant de l'annonce
   * @returns Un objet contenant les statistiques de l'annonce
   */
  private static async stats(annonceId: string) {
    const [destinataires, lus, accuses] = await Promise.all([
      prisma.annonceDestinataire.count({ where: { annonceId } }),
      prisma.annonceDestinataire.count({
        where: { annonceId, luAt: { not: null } },
      }),
      prisma.annonceDestinataire.count({
        where: { annonceId, accuseLe: { not: null } },
      }),
    ]);

    return { destinataires, lus, accuses };
  }

  /**
   * Retourne un objet représentant l'annonce avec le nombre de destinataires
   * @param annonce L'annonce à retourner
   * @param nombreDestinataires Le nombre de destinataires de l'annonce
   * @returns Un objet représentant l'annonce avec le nombre de destinataires
   */
  private static result(annonce: Annonce, nombreDestinataires = 0) {
    return { ...annonce, nombreDestinataires };
  }

  /**
   * Retourne les informations de pagination pour une liste d'éléments
   * @param page Le numéro de la page actuelle
   * @param limit Le nombre d'éléments par page
   * @param total Le nombre total d'éléments
   * @returns Un objet contenant les informations de pagination, incluant le nombre total de pages
   */
  private static pagination(page: number, limit: number, total: number) {
    return { page, limit, total, totalPages: Math.ceil(total / limit) };
  }
}
