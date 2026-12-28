export type MessagingRole =
  | "SUDO_ADMIN"
  | "ADMIN"
  | "USER"
  | "PROF"
  | "ELEVE"
  | "PARENT";

export interface MessagingUser {
  id: string;
  nom: string;
  prenom: string;
  email: string | null;
  role: MessagingRole;
  photoUrl: string | null;
}

export interface ConversationParticipant {
  id: string;
  conversationId: string;
  userId: string;
  joinedAt: string;
  lastReadAt: string | null;
  archivedAt: string | null;
  user: MessagingUser;
}

export interface MessagingMessage {
  id: string;
  conversationId: string;
  senderId: string;
  contenu: string;
  createdAt: string;
  updatedAt: string;
  sender: MessagingUser;
}

export interface ConversationSummary {
  id: string;
  sujet: string;
  schoolId: string;
  createdById: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  participants: ConversationParticipant[];
  messages: MessagingMessage[];
  unreadCount: number;
}

export interface ConversationDetail {
  id: string;
  sujet: string;
  schoolId: string;
  createdById: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  participants: ConversationParticipant[];
  messages: MessagingMessage[];
}

export interface CreateConversationInput {
  sujet: string;
  destinataireId: string;
  contenu: string;
  clientRequestId?: string;
}

export interface SendMessageInput {
  contenu: string;
  clientRequestId?: string;
}
