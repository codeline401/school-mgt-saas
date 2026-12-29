import { Role } from "../../../generated/prisma/enums.js";
import { prisma } from "../../../lib/prisma.js";

type UserContext = {
  userId: string;
  schoolId: string;
  role: string;
};

export class MessagerieError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
  ) {
    super(message);
    this.name = "MessagerieError";
  }
}

const WRITING_ROLES: Role[] = [Role.ADMIN, Role.PARENT, Role.PROF, Role.USER]; // Roles allowed to create and receive conversations

export class MessagerieService {
  /**
   * Retourne les destinataires disponibles pour l'ecole courante
   * Les parents peuvent ecrire aux administrateurs, utilisateurs et professeurs disponibles dans l'ecole courante
   * @param user Le contexte de l'utilisateur contenant userId, schoolId et role
   * @returns Une liste des utilisateurs disponibles pour la messagerie dans l'ecole courante
   */
  static async getContacts(user: UserContext) {
    this.requireSchool(user);

    return prisma.user.findMany({
      where: {
        schoolId: user.schoolId, // Filter users by the same school as the current user
        id: { not: user.userId }, // Exclude the current user from the results
        role: { in: WRITING_ROLES }, // Only include users with writing roles
      },
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        role: true,
        photoUrl: true,
        professeur: {
          select: { id: true },
        },
      },
      orderBy: [{ nom: "asc" }, { prenom: "asc" }],
    });
  }

  /**
   * Retourne les conversations disponibles pour l'utilisateur courant, triées par date de mise à jour la plus récente, avec le nombre de messages non lus pour chaque conversation.
   * @param user Le contexte de l'utilisateur contenant userId, schoolId et role
   * @returns Une liste des conversations disponibles pour l'utilisateur courant, enrichies avec le nombre de messages non lus
   */
  static async getConversations(user: UserContext) {
    this.requireSchool(user); // Ensure the user is associated with a school before fetching conversations

    const conversations = await prisma.conversation.findMany({
      where: {
        schoolId: user.schoolId, // Filter conversations by the same school as the current user
        archived: false, // Only include non-archived conversations
        participants: {
          some: {
            userId: user.userId, // Ensure the current user is a participant in the conversation
            archivedAt: null, // Ensure the current user has not archived this conversation
          },
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                nom: true,
                prenom: true,
                role: true,
                photoUrl: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1, // Only include the most recent message
          include: {
            sender: {
              select: {
                id: true,
                nom: true,
                prenom: true,
              },
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" }, // Order conversations by the most recently updated
    });

    // Enrichissement de chaque conversation avec le nombre de messages non lus pour l'utilisateur courant
    return Promise.all(
      conversations.map(async (conversation) => {
        const participant = conversation.participants.find(
          (item) => item.userId === user.userId, // Find the participant object for the current user
        );

        const unreadCount = await prisma.message.count({
          where: {
            conversationId: conversation.id, // Filter messages by the current conversation
            senderId: { not: user.userId }, // Only count messages not sent by the current user
            createdAt: participant?.lastReadAt
              ? { gt: participant.lastReadAt }
              : undefined, // Only count messages created after the last read timestamp of the participant
          },
        });

        return {
          // Return the conversation enriched with the unread message count for the current user
          ...conversation,
          unreadCount,
        };
      }),
    );
  }

  /**
   * Récupère une conversation par son identifiant et met à jour le dernier message lu pour l'utilisateur courant.
   * @param conversationId identifiant de la conversation
   * @param user utilisateur courant
   * @returns conversation enrichie avec le dernier message et le nombre de messages non lus pour l'utilisateur courant
   */
  static async getConversationById(conversationId: string, user: UserContext) {
    this.requireSchool(user); // Ensure the user is associated with a school

    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId, // Filter by the specified conversation ID
        schoolId: user.schoolId, // Ensure the conversation belongs to the user's school
        participants: {
          some: { userId: user.userId },
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                nom: true,
                prenom: true,
                role: true,
                photoUrl: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: "asc" },
          include: {
            sender: {
              select: {
                id: true,
                nom: true,
                prenom: true,
                role: true,
              },
            },
          },
        },
      },
    });

    if (!conversation) {
      throw new MessagerieError("Conversation non trouvée", 404);
    }

    return conversation;
  }

  static async markConversationRead(
    conversationId: string,
    messageId: string,
    user: UserContext,
  ) {
    this.requireSchool(user);

    const message = await prisma.message.findFirst({
      where: {
        id: messageId,
        conversationId,
        conversation: {
          schoolId: user.schoolId,
          participants: { some: { userId: user.userId } },
        },
      },
      select: { createdAt: true, senderId: true },
    });

    if (!message) {
      throw new MessagerieError(
        "Message non trouvé dans cette conversation",
        404,
      );
    }

    if (message.senderId === user.userId) {
      throw new MessagerieError(
        "Un message envoyé ne peut pas être acquitté comme reçu.",
        400,
      );
    }

    await prisma.conversationParticipant.updateMany({
      where: {
        conversationId,
        userId: user.userId,
        OR: [{ lastReadAt: null }, { lastReadAt: { lt: message.createdAt } }],
      },
      data: { lastReadAt: message.createdAt },
    });

    return { success: true };
  }

  /**
   * Crée une nouvelle conversation avec un destinataire et un message initial
   * @param input Données nécessaires pour créer une conversation (sujet, destinataire, contenu)
   * @param user Utilisateur courant
   * @returns La conversation créée avec les détails complets
   */
  static async createConversation(
    input: {
      sujet: string;
      destinataireId: string;
      contenu: string;
      clientRequestId?: string;
    },
    user: UserContext,
  ) {
    this.requireSchool(user); // Ensure the user is associated with a school
    this.requireWritingRole(user); // Ensure the user has the writing role

    if (input.clientRequestId) {
      const existing = await prisma.conversation.findFirst({
        where: {
          schoolId: user.schoolId,
          createdById: user.userId,
          clientRequestId: input.clientRequestId,
        },
        select: { id: true },
      });
      if (existing) {
        return this.getConversationById(existing.id, user);
      }
    }

    if (input.destinataireId === user.userId) {
      throw new MessagerieError(
        "Vous ne pouvez pas vous envoyer un message à vous-même.",
        400,
      );
    }

    const destinataire = await prisma.user.findFirst({
      where: {
        id: input.destinataireId,
        schoolId: user.schoolId,
        role: { in: WRITING_ROLES },
      },
      select: { id: true },
    });

    if (!destinataire) {
      throw new MessagerieError(
        "Destinataire introuvable dans votre ecole",
        404,
      );
    }

    const conversation = await prisma.$transaction(async (tx) => {
      const created = await tx.conversation.create({
        data: {
          sujet: input.sujet,
          schoolId: user.schoolId,
          createdById: user.userId,
          clientRequestId: input.clientRequestId ?? null,
          participants: {
            create: [{ userId: user.userId }, { userId: destinataire.id }],
          },
        },
      });

      await tx.message.create({
        data: {
          conversationId: created.id,
          senderId: user.userId,
          contenu: input.contenu,
        },
      });

      await tx.conversationParticipant.update({
        where: {
          conversationId_userId: {
            conversationId: created.id,
            userId: user.userId,
          },
        },
        data: {
          lastReadAt: new Date(), // Update the last read timestamp for the current user
        },
      });
      return created;
    });

    return this.getConversationById(conversation.id, user); // Return the full conversation details after creation
  }

  /**
   * Envoie un message dans une conversation existante.
   * @param conversationId identifiant de la conversation
   * @param contenu contenu du message
   * @param user utilisateur qui envoie le message
   * @returns le message créé avec les informations de l'expéditeur
   */
  static async sendMessage(
    conversationId: string,
    contenu: string,
    user: UserContext,
    clientRequestId?: string,
  ) {
    this.requireSchool(user); // Ensure the user is associated with a school

    if (clientRequestId) {
      const existing = await prisma.message.findFirst({
        where: {
          conversationId,
          senderId: user.userId,
          clientRequestId,
        },
        include: {
          sender: {
            select: { id: true, nom: true, prenom: true, role: true },
          },
        },
      });
      if (existing) return existing;
    }

    const participant = await prisma.conversationParticipant.findFirst({
      where: {
        conversationId,
        userId: user.userId, // Ensure the user is a participant in the conversation
        conversation: {
          schoolId: user.schoolId,
          archived: false,
        },
      },
      select: { id: true }, // Only select the id to check if the participant exists
    });

    if (!participant) {
      throw new MessagerieError(
        "Conversation introuvable ou acces refuse.",
        404,
      );
    }

    const message = await prisma.$transaction(async (tx) => {
      const created = await tx.message.create({
        data: {
          conversationId,
          senderId: user.userId,
          contenu,
          clientRequestId: clientRequestId ?? null,
        },
      });

      // Update the conversation's updatedAt timestamp to reflect the new message
      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      return created;
    });

    // Return the full message details including the sender information after creation
    return prisma.message.findUnique({
      where: {
        id: message.id,
      },
      include: {
        sender: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            role: true,
          },
        },
      },
    });
  }

  static async archiveConversation(conversationId: string, user: UserContext) {
    this.requireSchool(user); // Ensure the user is associated with a school

    const participant = await prisma.conversationParticipant.findFirst({
      where: {
        conversationId,
        userId: user.userId,
        conversation: { schoolId: user.schoolId },
      },
    });

    if (!participant) {
      throw new MessagerieError(
        "Conversation introuvable ou accès refusé.",
        404,
      );
    }

    // Archive the conversation for the current participant by setting the archivedAt timestamp
    await prisma.conversationParticipant.update({
      where: { id: participant.id },
      data: { archivedAt: new Date() },
    });

    return { success: true };
  }

  /**
   * Ensures that the user is associated with a school.
   * @param user The user context containing userId, schoolId, and role
   */
  private static requireSchool(user: UserContext): void {
    if (!user.schoolId) {
      throw new MessagerieError("Aucune ecole associee a l'utilisateur", 403);
    }
  }

  private static requireWritingRole(user: UserContext): void {
    if (!WRITING_ROLES.includes(user.role as Role)) {
      throw new MessagerieError(
        "Vous n'avez pas l'autorisation de creer une conversation.",
        403,
      );
    }
  }
}
